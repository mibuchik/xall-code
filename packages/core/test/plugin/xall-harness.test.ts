import { describe, expect } from "bun:test"
import { Agent } from "@xall-ai/core/agent"
import { Environment } from "@xall-ai/core/environment/index"
import { XallHarnessPlugin } from "@xall-ai/core/plugin/xall-harness"
import { Session } from "@xall-ai/core/session"
import { SessionMessage } from "@xall-ai/core/session/message"
import type { ToolHooks } from "@xall-ai/plugin/effect/tool"
import { Tool } from "@xall-ai/schema/tool"
import { Effect } from "effect"
import fs from "node:fs/promises"
import path from "node:path"
import { tmpdir } from "../fixture/tmpdir"
import { testEffect } from "../lib/effect"
import { PluginTestLayer } from "./fixture"
import { host } from "./host"

const it = testEffect(PluginTestLayer)

function setupHarness(directory: string) {
  return Effect.gen(function* () {
    const beforeHooks: Array<(event: ToolHooks["execute.before"]) => Effect.Effect<void, Tool.Error>> = []
    const afterHooks: Array<(event: ToolHooks["execute.after"]) => Effect.Effect<void, never>> = []
    const base = host()
    yield* XallHarnessPlugin.Plugin.effect(
      host({
        location: { ...base.location, directory: directory as any },
        session: {
          ...base.session,
          get: (() => Effect.succeed({ location: { directory } })) as any,
        },
        tool: {
          ...base.tool,
          hook: ((name: keyof ToolHooks, cb: any) =>
            Effect.sync(() => {
              if (name === "execute.before") beforeHooks.push(cb)
              if (name === "execute.after") afterHooks.push(cb)
              return { dispose: Effect.void }
            })) as any,
        },
      }),
    )

    const callBefore = (tool: string, input: Record<string, unknown>, sessionID = "ses_test_harness") =>
      Effect.gen(function* () {
        const event: ToolHooks["execute.before"] = {
          tool,
          input,
          sessionID: Session.ID.make(sessionID),
          agent: Agent.ID.make("build"),
          messageID: SessionMessage.ID.make("msg_1"),
          id: Tool.CallID.make("call_1"),
        }
        for (const hook of beforeHooks) {
          yield* hook(event)
        }
        return event
      })

    const callAfter = (tool: string, input: Record<string, unknown>, content = "ok", sessionID = "ses_test_harness") =>
      Effect.gen(function* () {
        const event: ToolHooks["execute.after"] = {
          tool,
          input,
          sessionID: Session.ID.make(sessionID),
          agent: Agent.ID.make("build"),
          messageID: SessionMessage.ID.make("msg_1"),
          id: Tool.CallID.make("call_1"),
          status: "completed",
          result: { output: undefined, content: [{ type: "text", text: content }] },
        }
        for (const hook of afterHooks) {
          yield* hook(event)
        }
        return event
      })

    return { callBefore, callAfter }
  })
}

describe("xall harness plugin", () => {
  it.live("blocks editing an existing file until it has been read in the session", () =>
    Effect.gen(function* () {
      yield* Environment.Service
      const tmp = yield* Effect.promise(() => tmpdir())
      try {
        const file = path.join(tmp.path, "example.ts")
        yield* Effect.promise(() => fs.writeFile(file, "const a = 1\n"))
        const harness = yield* setupHarness(tmp.path)

        const blocked = yield* harness
          .callBefore("edit", { path: "example.ts", oldString: "1", newString: "2" })
          .pipe(Effect.flip)
        expect(blocked.message).toContain("Read")

        yield* harness.callAfter("read", { path: "example.ts" }, "1: const a = 1")
        yield* harness.callBefore("edit", { path: "example.ts", oldString: "1", newString: "2" })

        const afterEdit = yield* harness.callAfter(
          "edit",
          { path: "example.ts", oldString: "1", newString: "2" },
          "Edited",
        )
        expect(afterEdit.status === "completed" && JSON.stringify(afterEdit.result.content)).toContain(
          "<system-reminder>",
        )
      } finally {
        yield* Effect.promise(() => tmp[Symbol.asyncDispose]())
      }
    }),
  )
})
