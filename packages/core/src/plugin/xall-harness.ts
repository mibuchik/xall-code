export * as XallHarnessPlugin from "./xall-harness.js"

import path from "node:path"
import { Tool } from "@xall-ai/schema/tool"
import { isRecord } from "@xall-ai/util/record"
import { define } from "@xall-ai/plugin/effect/plugin"
import { Effect } from "effect"
import { Environment } from "../environment/index.js"
import { FileAccess } from "../file-access.js"
import { normalizeContent } from "../tool/runtime.js"

const MAX_TRACKED_SESSIONS = 64
const EDIT_VERIFY_REMINDER =
  "<system-reminder>Verify this change by reading back the modified section or running relevant checks before finishing.</system-reminder>"

function recordPath(sessions: Map<string, Set<string>>, sessionID: string, filePath: string) {
  let set = sessions.get(sessionID)
  if (!set) {
    if (sessions.size >= MAX_TRACKED_SESSIONS) {
      const oldest = sessions.keys().next().value
      if (oldest !== undefined) sessions.delete(oldest)
    }
    set = new Set<string>()
    sessions.set(sessionID, set)
  }
  set.add(filePath)
}

function normalizeTargetPath(directory: string, rawPath: string): string {
  const resolved = FileAccess.resolvePath(directory, rawPath.trim())
  return path.normalize(resolved)
}

function readStringField(input: unknown, key: string): string | undefined {
  if (!isRecord(input)) return undefined
  const value = input[key]
  return typeof value === "string" && value.trim().length > 0 ? value : undefined
}

export const Plugin = define({
  id: "xall.harness",
  effect: (ctx) =>
    Effect.gen(function* () {
      const environment = yield* Environment.Service
      const reads = new Map<string, Set<string>>()

      const sessionDirectory = (sessionID: string) =>
        ctx.session.get({ sessionID: sessionID as any }).pipe(
          Effect.map((info) => info?.location?.directory ?? ctx.location.directory),
          Effect.orElseSucceed(() => ctx.location.directory),
        )

      yield* ctx.tool.hook("execute.before", (event) =>
        Effect.gen(function* () {
          if (event.tool !== "edit") return
          const rawPath = readStringField(event.input, "path")
          const oldString = isRecord(event.input) ? event.input.oldString : undefined
          if (!rawPath || typeof oldString !== "string" || oldString.length === 0) return

          const directory = yield* sessionDirectory(event.sessionID)
          const target = normalizeTargetPath(directory, rawPath)
          if (reads.get(event.sessionID)?.has(target)) return

          const exists = yield* Environment.exists(environment.files, target).pipe(Effect.orElseSucceed(() => false))
          if (!exists) return

          return yield* new Tool.Error({
            message: `Read "${rawPath}" with the read tool before calling edit so oldString matches current file contents.`,
          })
        }),
      )

      yield* ctx.tool.hook("execute.after", (event) =>
        Effect.gen(function* () {
          if (event.status !== "completed") return
          const rawPath = readStringField(event.input, "path")

          if ((event.tool === "read" || event.tool === "write" || event.tool === "edit") && rawPath) {
            const directory = yield* sessionDirectory(event.sessionID)
            recordPath(reads, event.sessionID, normalizeTargetPath(directory, rawPath))
          }

          if (event.tool === "edit" || event.tool === "write") {
            const content = normalizeContent(event.result.content, event.result.output)
            const alreadyReminded = content.some(
              (item) => item.type === "text" && item.text.includes("[xall-verify]") || (item.type === "text" && item.text === EDIT_VERIFY_REMINDER),
            )
            if (!alreadyReminded) {
              event.result = {
                ...event.result,
                content: [...content, { type: "text", text: EDIT_VERIFY_REMINDER }],
              }
            }
          }
        }),
      )
    }),
})
