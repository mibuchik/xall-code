import { expect, test } from "bun:test"
import path from "node:path"
import { isolatedEnv } from "../fixture/environment"
import { tmpdir } from "../fixture/tmpdir"

test("run --effort normalizes aliases, falls back to default model, and enables --mega-think before prompt", async () => {
  await using directory = await tmpdir()
  const requests: { method: string; path: string; directory: string | null; body?: unknown }[] = []
  const location = {
    directory: directory.path,
    project: { id: "project", directory: directory.path, canonical: directory.path },
  }
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const url = new URL(request.url)
      const text = await request.text()
      requests.push({
        method: request.method,
        path: url.pathname,
        directory: url.searchParams.get("location[directory]"),
        body: text ? JSON.parse(text) : undefined,
      })
      if (url.pathname === "/api/info")
        return Response.json({ version: "test", pid: 0, urls: [], paths: { tmp: directory.path } })
      if (request.method === "GET" && url.pathname === "/api/location") return Response.json(location)
      if (request.method === "GET" && url.pathname === "/api/agent")
        return Response.json({ location, data: [{ id: "build", name: "build", mode: "primary", hidden: false }] })
      if (request.method === "GET" && url.pathname === "/api/model/default")
        return Response.json({ location, data: { providerID: "ollama", id: "xallmi-lem:latest" } })
      if (request.method === "GET" && url.pathname === "/api/model")
        return Response.json({
          location,
          data: [{ id: "xallmi-lem:latest", modelID: "xallmi-lem:latest", providerID: "ollama", enabled: true }],
        })
      if (request.method === "POST" && url.pathname === "/api/session")
        return Response.json({
          data: {
            id: "ses_effort",
            projectID: "project",
            location: { directory: directory.path },
            cost: 0,
            tokens: { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } },
            time: { created: 1, updated: 1 },
          },
        })
      if (request.method === "POST" && url.pathname === "/api/rpc/xall.mega_think/set")
        return Response.json({ output: { enabled: true, updatedAt: 123 } })
      // Stop after RPC verification before opening a prompt stream.
      return new Response(null, { status: 503 })
    },
  })
  const child = Bun.spawn(
    [
      process.execPath,
      "run",
      "src/index.ts",
      "run",
      "--server",
      server.url.toString(),
      "--effort",
      "over-ultra",
      "--mega-think",
      "--format",
      "json",
      "check effort flags",
    ],
    {
      cwd: path.join(import.meta.dir, "../.."),
      env: isolatedEnv(directory.path, { PWD: directory.path }),
      signal: AbortSignal.timeout(25_000),
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    },
  )
  try {
    const [stdout, stderr] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ])
    const sessionCreate = requests.findIndex((item) => item.method === "POST" && item.path === "/api/session")
    const megaThinkRpc = requests.findIndex(
      (item) => item.method === "POST" && item.path === "/api/rpc/xall.mega_think/set",
    )
    const subscribe = requests.findIndex((item) => item.path === "/api/event")

    expect({
      create: requests[sessionCreate],
      megaThink: requests[megaThinkRpc],
      stdout,
      stderr,
    }).toMatchObject({
      create: {
        body: {
          model: { providerID: "ollama", id: "xallmi-lem:latest", variant: "over_ultra" },
        },
      },
      megaThink: {
        directory: directory.path,
        body: {
          input: { sessionID: "ses_effort", enabled: true },
        },
      },
    })
    expect(megaThinkRpc).toBeGreaterThan(sessionCreate)
    expect(subscribe).toBeGreaterThan(megaThinkRpc)
  } finally {
    child.kill()
    await child.exited
    await server.stop(true)
  }
}, 30_000)

test("run --effort rejects unknown effort names before touching a server", async () => {
  await using directory = await tmpdir()
  const child = Bun.spawn(
    [
      process.execPath,
      "run",
      "src/index.ts",
      "run",
      "--server",
      "http://127.0.0.1:9",
      "--effort",
      "bogus_level",
      "hello",
    ],
    {
      cwd: path.join(import.meta.dir, "../.."),
      env: isolatedEnv(directory.path, { PWD: directory.path }),
      signal: AbortSignal.timeout(25_000),
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    },
  )
  try {
    const [stdout, stderr, code] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ])
    expect(code).not.toBe(0)
    expect(stdout + stderr).toContain('Unknown effort profile "bogus_level"')
  } finally {
    child.kill()
    await child.exited
  }
}, 30_000)
