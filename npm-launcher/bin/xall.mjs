#!/usr/bin/env node
/**
 * XaLL Code npm launcher (Linux x64 & Windows x64).
 * Downloads the exact matching GitHub Release binary, verifies SHA-256 against SHA256SUMS.txt,
 * caches it locally, and forwards execution to `xall` / `xall.exe`.
 */

import { createHash } from "node:crypto"
import { spawn, spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const REPO = "mibuchik/xall-code"
const PKG_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "package.json")
const VERSION = JSON.parse(fs.readFileSync(PKG_PATH, "utf-8")).version
const TAG = `v${VERSION}`
const BASE_URL = `https://github.com/${REPO}/releases/download/${TAG}`

function cacheRoot() {
  if (process.platform === "win32") {
    const base = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local")
    return path.join(base, "xall-code", TAG)
  }
  const base = process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache")
  return path.join(base, "xall-code", TAG)
}

async function fetchBuffer(url) {
  const res = await fetch(url, { redirect: "follow" })
  if (!res.ok) {
    throw new Error(`Download failed (${res.status} ${res.statusText}): ${url}`)
  }
  return Buffer.from(await res.arrayBuffer())
}

function parseChecksum(sumsText, filename) {
  for (const line of sumsText.split(/\r?\n/)) {
    const match = /^([0-9a-fA-F]{64})\s+\*?(.+)$/.exec(line.trim())
    if (match && match[2].trim() === filename) {
      return match[1].toLowerCase()
    }
  }
  throw new Error(`Checksum for ${filename} not found in SHA256SUMS.txt`)
}

async function downloadVerified(filename, destFile) {
  console.error(`[xall-code] Fetching SHA256SUMS.txt (${TAG})...`)
  const sumsText = (await fetchBuffer(`${BASE_URL}/SHA256SUMS.txt`)).toString("utf-8")
  const expected = parseChecksum(sumsText, filename)

  console.error(`[xall-code] Downloading ${filename}...`)
  const data = await fetchBuffer(`${BASE_URL}/${filename}`)
  const actual = createHash("sha256").update(data).digest("hex")
  if (actual !== expected) {
    throw new Error(`SHA-256 mismatch for ${filename}! expected=${expected} actual=${actual}`)
  }

  fs.mkdirSync(path.dirname(destFile), { recursive: true })
  const tmp = `${destFile}.tmp.${process.pid}`
  fs.writeFileSync(tmp, data)
  fs.renameSync(tmp, destFile)
  console.error(`[xall-code] Verified SHA-256 (${actual.slice(0, 12)}...).`)
  return destFile
}

async function ensureBinary() {
  const platform = process.platform
  const arch = process.arch
  if (arch !== "x64" || (platform !== "linux" && platform !== "win32")) {
    throw new Error(
      `Unsupported platform ${platform}/${arch}. Prebuilt binaries target linux-x64 and win32-x64. ` +
        `Build from source: https://github.com/${REPO}`,
    )
  }

  const dir = cacheRoot()
  if (platform === "linux") {
    const binPath = path.join(dir, "xall")
    if (fs.existsSync(binPath)) return binPath
    const archive = `xall-code-${VERSION}-linux-x64.tar.gz`
    const archivePath = path.join(dir, archive)
    await downloadVerified(archive, archivePath)
    const tar = spawnSync("tar", ["-xzf", archivePath, "-C", dir], { stdio: "inherit" })
    if (tar.status !== 0) {
      throw new Error(`Failed to extract ${archive} (exit ${tar.status})`)
    }
    fs.rmSync(archivePath, { force: true })
    fs.chmodSync(binPath, 0o755)
    return binPath
  }

  const exePath = path.join(dir, "xall.exe")
  if (fs.existsSync(exePath)) return exePath
  const archive = `xall-code-${VERSION}-win-x64.zip`
  const archivePath = path.join(dir, archive)
  await downloadVerified(archive, archivePath)
  const ps = spawnSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      `Expand-Archive -LiteralPath '${archivePath.replace(/'/g, "''")}' -DestinationPath '${dir.replace(/'/g, "''")}' -Force`,
    ],
    { stdio: "inherit" },
  )
  if (ps.status !== 0) {
    throw new Error(`Failed to extract ${archive} (exit ${ps.status})`)
  }
  fs.rmSync(archivePath, { force: true })
  return exePath
}

async function main() {
  const args = process.argv.slice(2)
  if (args.includes("--launcher-version")) {
    console.log(VERSION)
    return
  }
  const bin = await ensureBinary()
  const child = spawn(bin, args, { stdio: "inherit" })
  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal)
      return
    }
    process.exit(code ?? 0)
  })
}

main().catch((err) => {
  console.error(`[xall-code] ERROR: ${err instanceof Error ? err.message : String(err)}`)
  process.exit(1)
})
