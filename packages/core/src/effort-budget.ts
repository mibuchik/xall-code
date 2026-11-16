import { Effort } from "@xall-ai/schema/effort"
import { MegaThink } from "@xall-ai/schema/mega-think"
import { eq } from "drizzle-orm"
import { Effect, Option, Schema } from "effect"
import type { Database } from "./database/database.js"
import { KVTable } from "./kv/sql.js"

const decodeState = Schema.decodeUnknownOption(MegaThink.State)

export const MEGA_THINK_KV_PREFIX = "xall.mega_think:session:"

export function megaThinkKey(sessionID: string): string {
  return `${MEGA_THINK_KV_PREFIX}${sessionID}`
}

/** Reads persisted `/mega-think` state for a session directly from SQLite KV storage. */
export const readMegaThinkEnabled = (db: Database.Interface["db"], sessionID: string): Effect.Effect<boolean> =>
  db
    .select({ value: KVTable.value })
    .from(KVTable)
    .where(eq(KVTable.key, megaThinkKey(sessionID)))
    .get()
    .pipe(
      Effect.map((row) => (row ? Option.getOrUndefined(decodeState(row.value))?.enabled === true : false)),
      Effect.orElseSucceed(() => false),
    )

/** Computes step budget for the current turn from agent steps, effort variant, and `/mega-think`. */
export function effectiveStepLimit(
  agentSteps: number | undefined,
  variant: string | undefined,
  megaThink: boolean,
): number | undefined {
  const resolved = Effort.resolveEffective({ variant, megaThink })
  if (!resolved) return agentSteps
  return agentSteps ?? resolved.maxSteps
}
