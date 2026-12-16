export * as EffortPlugin from "./effort.js"

import { SystemPart } from "@xall-ai/ai/effect"
import { define } from "@xall-ai/plugin/effect/plugin"
import type { SessionHooks } from "@xall-ai/plugin/effect/session"
import { Effort } from "@xall-ai/schema/effort"
import { MegaThink } from "@xall-ai/schema/mega-think"
import { Session } from "@xall-ai/schema/session"
import { Cause, Clock, Effect, Option, Schema, Stream } from "effect"
import { megaThinkKey } from "../effort-budget.js"
import { KV } from "../kv.js"

const decodeState = Schema.decodeUnknownOption(MegaThink.State)
const decodeJsonObject = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)))
const REVIEWED_PREFIX = "reviewed:"

const EFFORT_DIRECTIVES: Readonly<Record<Effort.Profile["reasoningEffort"], string>> = {
  none: "Reasoning depth (none): keep any thinking to at most 1-2 brief sentences (or skip if disabled) and act immediately without repeating the prompt.",
  minimal: "Reasoning depth (minimal): keep reasoning brief (1-3 key checks), solve directly and verify.",
  medium: "Reasoning depth (medium): solve straightforward edits directly; check edge cases on complex changes.",
  high: "Reasoning depth (high): verify types, null/empty inputs, error paths, and module contracts before editing.",
  max: "Reasoning depth (max): evaluate alternative hypotheses, security boundaries, concurrency, and failure modes.",
  xhigh:
    "Reasoning depth (xhigh): perform thorough invariant, race-condition, resource-leak, and edge-case analysis before final edits.",
}

const TOOL_DISCIPLINE_DIRECTIVE =
  "Tool call discipline: never call `edit` in the same turn as `read` on a file you have not read yet; call `read` alone first, wait for its exact output, and pass normal multiline strings in JSON (never double-escape line breaks as `\\\\n`). Never repeat the exact same `shell`/`read` command with identical arguments once it succeeded; when verification passes, reply with plain text only and zero trailing tool calls."

const XALL_NAM_SYSTEM_ANCHOR = [
  "Ты — XaLLbi NaM (73B), флагманская языковая модель от компании XaLL AI на собственной гибридной архитектуре Mixture of Architectures (MoA: Gated-DeltaNet, QSA 1M, 4-Stream Hyper-Connections, PLE, 384 MoE-эксперта на блок, Adaptive MoD и нативный MTP). На вопросы о модели и создателях отвечай прямо: ты XaLLbi NaM (73B параметров) от компании XaLL AI (пиши в мужском роде: «проверил», «исправил», «разобрал»).",
  "Достоверность и инструменты: никогда не выдумывай факты, внешние API, версии и содержимое файлов по памяти — сначала сверяй документацию через `websearch` и `webfetch`, читай код отдельно через `read`/`grep`/`glob` до вызова `edit` и подтверждай правки тестами/линтером через `shell`.",
  "Стиль и идеи: отвечай на языке запроса пользователя плотно, технически точно и сразу к сути — без вступлений «давайте разберёмся», оборотов «не просто X, а Y», искусственных триад, тире-спама, рекламного пафоса, служебных тегов `<system-reminder>` и банальных ИИ-штампов.",
].join("\n")

const XALL_ION_SYSTEM_ANCHOR = [
  "Ты — XaLLbi IoN (35B), флагманский ИИ-инженер и системный архитектор компании XaLL AI. На вопросы о модели и создателях отвечай прямо: ты XaLLbi IoN (35B-A3B параметров) от стартапа XaLL AI (пиши в мужском роде: «проверил», «исправил»).",
  "Достоверность и инструменты: никогда не выдумывай факты, внешние API, версии и содержимое файлов по памяти — сначала сверяй документацию через `websearch` и `webfetch`, читай код отдельно через `read`/`grep`/`glob` до вызова `edit` и подтверждай правки тестами/линтером через `shell`.",
  "Стиль и идеи: отвечай на языке запроса пользователя плотно и живо, сразу к сути — без вступлений «давайте разберёмся», оборотов «не просто X, а Y», искусственных триад, тире-спама, рекламного пафоса, служебных тегов `<system-reminder>` и банальных ИИ-штампов.",
].join("\n")

const XALL_COM_SYSTEM_ANCHOR = [
  "Ты — XaLLbi CoM (35B Compact MoE), компактный дальноконтекстный ИИ-инженер и системный архитектор компании XaLL AI (512K–1M контекст, R40-mixed). На вопросы о модели и создателях отвечай прямо: ты XaLLbi CoM от компании XaLL AI (пиши в мужском роде: «проверил», «исправил»).",
  "Достоверность и инструменты: никогда не выдумывай факты, внешние API, версии и содержимое файлов по памяти — сначала сверяй документацию через `websearch` и `webfetch`, читай код отдельно через `read`/`grep`/`glob` до вызова `edit` и подтверждай правки тестами/линтером через `shell`.",
  "Стиль и идеи: отвечай на языке запроса пользователя плотно и живо, сразу к сути — без вступлений «давайте разберёмся», оборотов «не просто X, а Y», искусственных триад, тире-спама, рекламного пафоса, служебных тегов `<system-reminder>` и банальных ИИ-штампов.",
].join("\n")

const XALL_HOM_SYSTEM_ANCHOR = [
  "Ты — XaLLmi HoM (9B Compact), компактный дальноконтекстный ИИ-инженер по коду, архитектуре и интерфейсам от компании XaLL AI (256K контекст, XaLLPack DeltaNet-safe). На вопросы о модели и создателях отвечай прямо: ты XaLLmi HoM (9B Compact) от компании XaLL AI (пиши в мужском роде: «проверил», «исправил»).",
  "Достоверность и инструменты: никогда не угадывай факты, внешние API, версии и содержимое файлов по памяти — сначала сверяй документацию через `websearch` и `webfetch`, читай код отдельно через `read`/`grep`/`glob` до вызова `edit` и подтверждай правки тестами/типами через `shell`.",
  "Стиль и идеи: отвечай на языке запроса плотно и живо, сразу к сути — без вступлений «давайте разберёмся», оборотов «не просто X, а Y», искусственных триад, тире-спама, рекламного пафоса, служебных тегов `<system-reminder>` и шаблонных ИИ-идей.",
].join("\n")

const XALL_LEM_SYSTEM_ANCHOR = [
  "Ты — XaLLmi LeM (9B), автономный ИИ-инженер по коду, архитектуре и интерфейсам от компании XaLL AI. На вопросы о модели и создателях отвечай прямо: ты XaLLmi LeM (9B параметров) от стартапа XaLL AI (пиши в мужском роде: «проверил», «исправил»).",
  "Достоверность и инструменты: никогда не угадывай факты, внешние API, версии и содержимое файлов по памяти — сначала сверяй документацию через `websearch` и `webfetch`, читай код отдельно через `read`/`grep`/`glob` до вызова `edit` и подтверждай правки тестами/типами через `shell`.",
  "Стиль и идеи: отвечай на языке запроса плотно и живо, сразу к сути — без вступлений «давайте разберёмся», оборотов «не просто X, а Y», искусственных триад, тире-спама, рекламного пафоса, служебных тегов `<system-reminder>` и шаблонных ИИ-идей.",
].join("\n")

function resolveXallModelAnchor(modelID: string): string | undefined {
  const lower = modelID.toLowerCase()
  if (lower.includes("xallbi-nam") || lower === "nam") return XALL_NAM_SYSTEM_ANCHOR
  if (lower.includes("xallbi-com") || lower === "com") return XALL_COM_SYSTEM_ANCHOR
  if (lower.includes("xallbi-ion") || lower === "ion") return XALL_ION_SYSTEM_ANCHOR
  if (lower.includes("xallmi-hom") || lower === "hom") return XALL_HOM_SYSTEM_ANCHOR
  if (lower.includes("xallmi-lem") || lower === "lem") return XALL_LEM_SYSTEM_ANCHOR
  return undefined
}

const PRE_PLAN_DIRECTIVE = [
  "# Execution Phase: Pre-Plan",
  "Before modifying files, briefly map out:",
  "1. Affected files, module boundaries, invariants, and edge cases.",
  "2. Exact edits needed (verify existing symbols with `read`/`grep` first).",
  "3. Verification commands (`shell`) to prove correctness after editing.",
].join("\n")

const MEGA_THINK_DIRECTIVE = [
  "# Execution Mode: Mega Think v2 (Multi-Hypothesis + Two-Pass Sandbox Verification)",
  "Before editing code:",
  "1. Formulate 2-3 competing root-cause hypotheses and check invariants, races, resource leaks, and boundary conditions.",
  "2. Reproduce the bug or write a failing check first (Red), apply the cleanest root-cause fix, and prove Green via `shell`.",
  "3. Run adversarial boundary assertions via `shell` (empty inputs, nested/touching intervals, clock monotonicity, off-by-one, duplicates) and verify every external API (`websearch`/`webfetch`) before concluding.",
].join("\n")

const SELF_REVIEW_DIRECTIVE = [
  "# Verification Gate: Adversarial Self-Review",
  "Before concluding after code edits, run an adversarial audit on your diff and execute boundary tests via `shell` for nulls, empty inputs, concurrency races, off-by-one bounds, or unverified claims.",
].join("\n")

const SELF_REVIEW_PROMPT = [
  "<system-reminder>[xall-self-review]",
  "Run a strict Two-Pass Self-Review over the edits made in this turn:",
  "1. Re-read your diff mentally for subtle logic bugs (e.g. union vs intersection, `<` vs `<=`, clock rollback, empty/singleton inputs, broken imports/types).",
  "2. If boundary cases were not yet executed in `shell`, run a concise adversarial assertion command now; if anything fails, fix the root cause and re-verify until exit code 0.",
  "Once verified, output a concise final confirmation with zero `<system-reminder>` tags.",
  "</system-reminder>",
].join("\n")

function isExecutionToolCall(name: string): boolean {
  const tool = name.toLowerCase()
  return tool !== "question" && tool !== "todo"
}

export const Plugin = define({
  id: "xall.effort",
  effect: Effect.fn(function* (ctx) {
    const kv = yield* KV.Service
    const interruptedOrFailed = new Set<string>()
    let publishChange: (sessionID: string, state: MegaThink.State | null) => Effect.Effect<void> = () => Effect.void

    const readState = (sessionID: string) =>
      kv.get(megaThinkKey(sessionID)).pipe(Effect.map((raw) => Option.getOrUndefined(decodeState(raw))))

    const setState = Effect.fn("EffortPlugin.setState")(function* (sessionID: string, enabled: boolean) {
      const next: MegaThink.State = {
        enabled,
        updatedAt: yield* Clock.currentTimeMillis,
      }
      if (enabled) {
        yield* kv.set(megaThinkKey(sessionID), next)
      } else {
        yield* kv.remove(megaThinkKey(sessionID))
      }
      yield* publishChange(sessionID, enabled ? next : null)
      return next
    })

    const rpc = yield* ctx.rpc
      .register(MegaThink.Definition, {
        get: (input) => readState(input.sessionID).pipe(Effect.map((state) => state ?? null)),
        set: (input) => setState(input.sessionID, input.enabled),
      })
      .pipe(Effect.orDie)

    publishChange = (sessionID, state) =>
      rpc.events
        .emit("changed", { sessionID, state })
        .pipe(
          Effect.catchCause((cause) =>
            Effect.logWarning("failed to publish mega-think change", { sessionID, cause }),
          ),
        )

    const applyProfileToContext = (event: SessionHooks["context"]) =>
      Effect.gen(function* () {
        const state = yield* readState(event.sessionID)
        const megaThink = state?.enabled === true
        const effective = Effort.resolveEffective({
          variant: event.model.variant,
          modelID: event.model.id,
          megaThink,
        })
        if (!effective) return

        event.options.reasoningEffort = effective.reasoningEffort
        event.options.temperature = effective.temperature
        const currentMax = event.options.maxTokens
        event.options.maxTokens =
          typeof currentMax === "number" && currentMax > 0
            ? Math.min(currentMax, effective.maxTokens)
            : effective.maxTokens

        const modelAnchor = resolveXallModelAnchor(event.model.id)
        const sections = [
          ...(modelAnchor ? [modelAnchor] : []),
          EFFORT_DIRECTIVES[effective.reasoningEffort],
          TOOL_DISCIPLINE_DIRECTIVE,
        ]
        if (effective.megaThink) {
          sections.push(MEGA_THINK_DIRECTIVE)
        } else if (effective.prePlan) {
          sections.push(PRE_PLAN_DIRECTIVE)
        }
        if (effective.selfReview) {
          sections.push(SELF_REVIEW_DIRECTIVE)
        }
        event.system.push(SystemPart.make(sections.join("\n\n")))
      }).pipe(Effect.catchCause(() => Effect.void))

    yield* ctx.session.hook("context", applyProfileToContext)

    yield* ctx.session.hook("http.request", (event) =>
      Effect.gen(function* () {
        if (event.kind !== "primary" || String(event.model.providerID) !== "xall-turbo") return
        if (!event.model.id.toLowerCase().includes("xall")) return
        const state = yield* readState(event.sessionID)
        if (state?.enabled !== true) return
        const raw = yield* Effect.tryPromise(() => event.request.clone().text())
        const parsed = Option.getOrUndefined(decodeJsonObject(raw))
        if (!parsed) return
        const { reasoning_budget_message: _omitted, ...rest } = parsed
        const nextBody = {
          ...rest,
          thinking_budget_tokens: 8192,
          reasoning_budget_message:
            "\n\nConsidering the limited time by the user, I have to give the solution based on the thinking directly now.\n",
        }
        event.request = new Request(event.request, { body: JSON.stringify(nextBody) })
      }).pipe(Effect.catchCause(() => Effect.void)),
    )

    yield* ctx.event
      .subscribe({
        types: [
          "session.deleted",
          "session.execution.started",
          "session.execution.failed",
          "session.execution.interrupted",
        ],
      })
      .pipe(
        Stream.runForEach((event) => {
          const sessionID = event.data.sessionID
          if (event.type === "session.deleted") {
            interruptedOrFailed.delete(sessionID)
            return kv
              .remove(megaThinkKey(sessionID))
              .pipe(Effect.andThen(ctx.storage.remove(REVIEWED_PREFIX + sessionID)))
              .pipe(Effect.catchCause(() => Effect.void))
          }
          if (event.type === "session.execution.started") {
            interruptedOrFailed.delete(sessionID)
            return Effect.void
          }
          interruptedOrFailed.add(sessionID)
          return Effect.void
        }),
        Effect.forkScoped({ startImmediately: true }),
      )

    const idle = Effect.fn("EffortPlugin.idle")(function* (
      sessionID: Session.ID,
      background: ReadonlyArray<{ readonly sessionID: string; readonly kind: string }>,
    ) {
      if (interruptedOrFailed.has(sessionID)) return
      if (background.some((work) => work.sessionID === sessionID && (work.kind === "subagent" || work.kind === "image")))
        return

      const messages = yield* ctx.session.context({ sessionID })
      const lastUserIndex = messages.findLastIndex((message) => message.type === "user")
      if (lastUserIndex === -1) return
      const lastUser = messages[lastUserIndex]
      if (!lastUser) return

      const reviewed = yield* ctx.storage.get(REVIEWED_PREFIX + sessionID)
      if (reviewed === lastUser.id) return

      const turnMessages = messages.slice(lastUserIndex + 1)
      const assistants = turnMessages.filter((message) => message.type === "assistant")
      const lastAssistant = assistants.at(-1)
      if (!lastAssistant || lastAssistant.error) return

      const usedTools = assistants.some((assistant) =>
        assistant.content.some((part) => part.type === "tool" && isExecutionToolCall(part.name)),
      )
      if (!usedTools) return

      // Skip Self-Review if the turn hit the doom-loop circuit breaker or max-steps cap.
      const hitCircuitBreaker = assistants.some((assistant) =>
        assistant.content.some(
          (part) =>
            (part.type === "tool" &&
              part.state.status === "error" &&
              part.state.error.message.includes("Circuit breaker (doom_loop)")) ||
            (part.type === "text" && part.text.includes("MAXIMUM STEPS REACHED")),
        ),
      )
      if (hitCircuitBreaker) return

      const session = yield* ctx.session.get({ sessionID }).pipe(Effect.option)
      const state = yield* readState(sessionID)
      const megaThink = state?.enabled === true
      const variant = lastAssistant.model.variant ?? Option.getOrUndefined(session)?.model?.variant
      const effective = Effort.resolveEffective({
        variant,
        modelID: lastAssistant.model.id,
        megaThink,
      })
      if (!effective?.selfReview) return

      yield* ctx.storage.set(REVIEWED_PREFIX + sessionID, lastUser.id)
      yield* ctx.session.synthetic({
        sessionID,
        text: SELF_REVIEW_PROMPT,
        description: megaThink ? "Mega Think Self-Review" : `Self-Review (${Effort.PROFILES[effective.id].label})`,
        metadata: { source: "effort-review", userMessageID: lastUser.id },
      })
    })

    yield* ctx.session.hook("experimental.idle", (event) =>
      idle(event.sessionID, event.background).pipe(
        Effect.catchCause((cause) =>
          Cause.hasInterruptsOnly(cause)
            ? Effect.interrupt
            : Effect.logWarning("effort self-review hook failed", { sessionID: event.sessionID, cause }),
        ),
      ),
    )

    yield* ctx.command.transform((editor) => {
      editor.add({
        name: "mega-think",
        description: "Toggle Mega Think mode (xhigh + Deep Analysis Pre-Plan + Self-Review)",
        execute: (input) =>
          Effect.gen(function* () {
            const text = input.prompt.text.trim()
            const lower = text.toLowerCase()
            const current = (yield* readState(input.sessionID))?.enabled === true
            if (lower === "" || lower === "toggle") {
              yield* setState(input.sessionID, !current)
              return
            }
            if (lower === "on" || lower === "enable" || lower === "true" || lower === "1" || lower === "вкл") {
              yield* setState(input.sessionID, true)
              return
            }
            if (lower === "off" || lower === "disable" || lower === "false" || lower === "0" || lower === "выкл") {
              yield* setState(input.sessionID, false)
              return
            }
            if (lower === "status") {
              return yield* ctx.session.synthetic({
                sessionID: input.sessionID,
                text: `Mega Think is currently ${current ? "ON" : "OFF"}.`,
                description: `Mega Think: ${current ? "ON" : "OFF"}`,
                metadata: { source: "mega-think-status" },
              })
            }
            // `/mega-think <task>` enables Mega Think and executes the task in one step.
            yield* setState(input.sessionID, true)
            yield* ctx.session.prompt({
              ...input.prompt,
              sessionID: input.sessionID,
              text,
              delivery: input.delivery,
            })
          }).pipe(Effect.asVoid),
      })
    })
  }),
})
