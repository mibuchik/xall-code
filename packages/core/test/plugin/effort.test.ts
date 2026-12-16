import { describe, expect, test } from "bun:test"
import { LanguageModel, type LLMRequest } from "@xall-ai/ai/effect"
import { OpenAIChat } from "@xall-ai/ai/protocols/openai-chat"
import { TestLLM } from "@xall-ai/ai/testing"
import { Agent } from "@xall-ai/core/agent"
import { AppNodeBuilder } from "@xall-ai/core/effect/app-node-builder"
import { LayerNodePlatform } from "@xall-ai/core/effect/app-node-platform"
import { effectiveStepLimit, megaThinkKey } from "@xall-ai/core/effort-budget"
import { Watcher } from "@xall-ai/core/filesystem/watcher"
import { Job } from "@xall-ai/core/job"
import { KV } from "@xall-ai/core/kv"
import { LocationServiceMap } from "@xall-ai/core/location-service-map"
import { Model } from "@xall-ai/core/model"
import { Provider } from "@xall-ai/core/provider"
import { AbsolutePath } from "@xall-ai/core/schema"
import { Session } from "@xall-ai/core/session"
import { SessionRunnerModel } from "@xall-ai/core/session/runner/model"
import { Effort } from "@xall-ai/schema/effort"
import { MegaThink } from "@xall-ai/schema/mega-think"
import { LayerNode } from "@xall-ai/util/effect/layer-node"
import { Global } from "@xall-ai/util/global"
import { Effect, Layer, Option, Schema } from "effect"
import { tempGlobalLayer } from "../fixture/global"
import { offlineModels } from "../fixture/models"
import { tmpdirScoped } from "../fixture/tmpdir"
import { testEffect } from "../lib/effect"

const llmLayer = TestLLM.testLayer({ fallback: TestLLM.text("Done", "done") })
const it = testEffect(
  Layer.merge(
    llmLayer,
    AppNodeBuilder.build(LayerNode.group([Session.node, LocationServiceMap.node, Job.node, KV.node]), [
      Global.node.replace(tempGlobalLayer),
      offlineModels,
      Watcher.node.replace(Watcher.configured({ enabled: false })),
      LayerNodePlatform.llmClient.replace(llmLayer),
      SessionRunnerModel.node.replace(
        Layer.succeed(SessionRunnerModel.Service, {
          resolve: (session) =>
            Effect.succeed(
              SessionRunnerModel.resolved(
                LanguageModel.make({
                  id: session.model?.id ?? "xallmi-lem:latest",
                  provider: session.model?.providerID ?? "ollama",
                  route: OpenAIChat.route,
                }),
                {
                  capabilities: { tools: true, input: ["text"], output: ["text"] },
                  cost: [],
                  limit: { context: 32_768, output: 16_384 },
                  variant: session.model?.variant,
                },
              ),
            ),
        }),
      ),
    ]),
  ),
)

const decodeState = Schema.decodeUnknownOption(MegaThink.State)

function readMegaThink(sessionID: Session.ID) {
  return KV.Service.use((kv) => kv.get(megaThinkKey(sessionID))).pipe(
    Effect.map((value) => Option.getOrUndefined(decodeState(value))),
  )
}

function createSession(variant?: string, id = "xallmi-lem:latest") {
  return Effect.gen(function* () {
    const tmp = yield* tmpdirScoped()
    const sessions = yield* Session.Service
    return yield* sessions.create({
      location: { directory: AbsolutePath.make(tmp.path) },
      title: "Effort session",
      agent: Agent.ID.make("build"),
      model: Model.Ref.make({
        providerID: Provider.ID.make("ollama"),
        id: Model.ID.make(id),
        ...(variant ? { variant: Model.VariantID.make(variant) } : {}),
      }),
    })
  })
}

describe("Effort profiles schema & step budgets", () => {
  test("defines all 7 effort profiles with monotonic budgets and alias normalization", () => {
    expect(Effort.EFFORT_ORDER).toEqual(["ultra_low", "low", "advanced", "high", "mega", "ultra", "over_ultra"])
    expect(Effort.hasAllEffortVariants(Effort.EFFORT_ORDER)).toBe(true)
    expect(Effort.hasAllEffortVariants(["none", "low", "medium", "high"])).toBe(false)

    expect(Effort.normalizeEffortID("u-low")).toBe("ultra_low")
    expect(Effort.normalizeEffortID("ultra-low")).toBe("ultra_low")
    expect(Effort.normalizeEffortID("adv")).toBe("advanced")
    expect(Effort.normalizeEffortID("over-ultra")).toBe("over_ultra")
    expect(Effort.normalizeEffortID("over-u")).toBe("over_ultra")

    const lemOverUltra = Effort.resolveEffective({ variant: "over_ultra", modelID: "xallmi-lem:latest" })
    const ionOverUltra = Effort.resolveEffective({ variant: "over_ultra", modelID: "xallbi-ion:latest" })
    const ionUltraLow = Effort.resolveEffective({ variant: "ultra_low", modelID: "xallbi-ion:latest" })
    expect(lemOverUltra).toMatchObject({
      id: "over_ultra",
      reasoningEffort: "xhigh",
      temperature: 0.18,
      maxTokens: 16384,
      maxSteps: 42,
      prePlan: true,
      selfReview: true,
      megaThink: false,
    })
    expect(ionOverUltra?.temperature).toBe(0.2)
    expect(ionUltraLow?.maxTokens).toBe(3072)

    const megaOverride = Effort.resolveEffective({
      variant: "ultra_low",
      modelID: "xallmi-lem:latest",
      megaThink: true,
    })
    expect(megaOverride).toMatchObject({
      id: "ultra_low",
      reasoningEffort: "xhigh",
      maxTokens: 16384,
      maxSteps: 34,
      prePlan: true,
      selfReview: true,
      megaThink: true,
    })
  })

  test("computes effective step limits across variants and explicit agent overrides", () => {
    expect(effectiveStepLimit(undefined, "ultra_low", false)).toBe(8)
    expect(effectiveStepLimit(undefined, "mega", false)).toBe(28)
    expect(effectiveStepLimit(undefined, "over_ultra", false)).toBe(42)
    expect(effectiveStepLimit(undefined, "ultra_low", true)).toBe(34)
    expect(effectiveStepLimit(5, "over_ultra", true)).toBe(5)
    expect(effectiveStepLimit(undefined, "default", false)).toBeUndefined()
  })
})

describe("EffortPlugin & /mega-think integration", () => {
  it.live("applies ultra_low options cleanly without Pre-Plan or Self-Review", () =>
    Effect.gen(function* () {
      const seen: LLMRequest[] = []
      yield* TestLLM.Test.use((llm) =>
        llm.serve((request) => {
          seen.push(request)
          return TestLLM.text("Quick answer", "quick")
        }),
      )
      const sessions = yield* Session.Service
      const session = yield* createSession("ultra_low")

      yield* sessions.prompt({ sessionID: session.id, text: "Ping" })
      yield* sessions.wait(session.id)

      expect(seen).toHaveLength(1)
      expect(seen[0]?.temperature).toBe(0.1)
      expect(seen[0]?.maxTokens).toBe(1024)
      const systemText = seen[0]?.system.map((part) => part.text).join("\n") ?? ""
      expect(systemText).toContain("XaLLmi LeM (9B)")
      expect(systemText).toContain("Reasoning depth (none)")
      expect(systemText).not.toContain("Execution Phase: Pre-Plan")
      expect(systemText).not.toContain("Verification Gate:")
    }),
  )

  it.live("injects XaLLbi IoN identity, web-grounding, and humanizer system anchor on IoN sessions", () =>
    Effect.gen(function* () {
      const seen: LLMRequest[] = []
      yield* TestLLM.Test.use((llm) =>
        llm.serve((request) => {
          seen.push(request)
          return TestLLM.text("IoN ready", "ion")
        }),
      )
      const sessions = yield* Session.Service
      const session = yield* createSession("high", "xallbi-ion:latest")

      yield* sessions.prompt({ sessionID: session.id, text: "Check architecture" })
      yield* sessions.wait(session.id)

      expect(seen).toHaveLength(1)
      expect(seen[0]?.temperature).toBe(0.25)
      expect(seen[0]?.maxTokens).toBe(8192)
      const systemText = seen[0]?.system.map((part) => part.text).join("\n") ?? ""
      expect(systemText).toContain("XaLLbi IoN (35B)")
      expect(systemText).toContain("websearch")
      expect(systemText).toContain("давайте разберёмся")
    }),
  )

  it.live("injects distinct personas for XaLLbi NaM (73B), XaLLbi CoM, and XaLLmi HoM (never LeM)", () =>
    Effect.gen(function* () {
      const seen: LLMRequest[] = []
      yield* TestLLM.Test.use((llm) =>
        llm.serve((request) => {
          seen.push(request)
          return TestLLM.text("Model ready", "multi")
        }),
      )
      const sessions = yield* Session.Service
      for (const spec of ["xallbi-nam:latest", "xallbi-com:latest", "xallmi-hom:latest"]) {
        const session = yield* createSession("high", spec)
        yield* sessions.prompt({ sessionID: session.id, text: "Who are you?" })
        yield* sessions.wait(session.id)
      }

      expect(seen).toHaveLength(3)
      const namSys = seen[0]?.system.map((part) => part.text).join("\n") ?? ""
      const comSys = seen[1]?.system.map((part) => part.text).join("\n") ?? ""
      const homSys = seen[2]?.system.map((part) => part.text).join("\n") ?? ""

      expect(namSys).toContain("XaLLbi NaM (73B)")
      expect(namSys).not.toContain("XaLLmi LeM")
      expect(comSys).toContain("XaLLbi CoM")
      expect(comSys).not.toContain("XaLLmi LeM")
      expect(homSys).toContain("XaLLmi HoM (9B Compact)")
      expect(homSys).not.toContain("XaLLmi LeM")
    }),
  )

  it.live("injects Pre-Plan for mega and triggers a single Self-Review after tool work on ultra", () =>
    Effect.gen(function* () {
      const seen: LLMRequest[] = []
      let step = 0
      yield* TestLLM.Test.use((llm) =>
        llm.serve((request) => {
          seen.push(request)
          step++
          if (step === 1) return TestLLM.toolCall("call-1", "read", { path: "missing.ts" })
          if (step === 2) return TestLLM.text("Applied fix", "work")
          return TestLLM.text("Verified clean", "review")
        }),
      )
      const sessions = yield* Session.Service
      const session = yield* createSession("ultra")

      yield* sessions.prompt({ sessionID: session.id, text: "Fix missing.ts" })
      yield* sessions.wait(session.id)

      // 3 calls total: step 1 (tool), step 2 (answer), step 3 (one-shot Self-Review).
      expect(seen).toHaveLength(3)
      expect(seen[0]?.temperature).toBe(0.18)
      expect(seen[0]?.maxTokens).toBe(12288)
      const systemText = seen[0]?.system.map((part) => part.text).join("\n") ?? ""
      expect(systemText).toContain("Execution Phase: Pre-Plan")
      expect(systemText).toContain("Verification Gate: Adversarial Self-Review")
      expect(JSON.stringify(seen[2]?.messages.at(-1))).toContain("[xall-self-review]")
    }),
  )

  it.live("toggles /mega-think via command, forces Deep Analysis + Self-Review, and cleans up on delete", () =>
    Effect.gen(function* () {
      const seen: LLMRequest[] = []
      yield* TestLLM.Test.use((llm) =>
        llm.serve((request) => {
          seen.push(request)
          return TestLLM.text("Deep result", "deep")
        }),
      )
      const sessions = yield* Session.Service
      const session = yield* createSession("ultra_low")

      yield* sessions.command({ sessionID: session.id, command: "mega-think", text: "" })
      expect((yield* readMegaThink(session.id))?.enabled).toBe(true)

      yield* sessions.prompt({ sessionID: session.id, text: "Analyze invariant" })
      yield* sessions.wait(session.id)

      expect(seen).toHaveLength(1)
      expect(seen[0]?.maxTokens).toBe(16384)
      const systemText = seen[0]?.system.map((part) => part.text).join("\n") ?? ""
      expect(systemText).toContain("Execution Mode: Mega Think")
      expect(systemText).toContain("Verification Gate: Adversarial Self-Review")

      yield* sessions.command({ sessionID: session.id, command: "mega-think", text: "off" })
      expect(yield* readMegaThink(session.id)).toBeUndefined()

      yield* sessions.command({ sessionID: session.id, command: "mega-think", text: "on" })
      expect((yield* readMegaThink(session.id))?.enabled).toBe(true)
      yield* sessions.remove(session.id)
      expect(yield* readMegaThink(session.id)).toBeUndefined()
    }),
  )

  it.live("breaks identical repeated tool-call doom loops in <= 4 steps and anchors tool JSON schema patterns", () =>
    Effect.gen(function* () {
      const seen: LLMRequest[] = []
      let step = 0
      yield* TestLLM.Test.use((llm) =>
        llm.serve((request) => {
          seen.push(request)
          step++
          if (request.toolChoice?.type === "none") {
            return TestLLM.text("Stopped repeating and concluding cleanly.", "loop-broken")
          }
          return TestLLM.toolCall(`loop-${step}`, "read", { path: "nonexistent_repeat.py" })
        }),
      )
      const sessions = yield* Session.Service
      const session = yield* createSession("over_ultra")

      yield* sessions.prompt({ sessionID: session.id, text: "Check nonexistent_repeat.py" })
      yield* sessions.wait(session.id)

      // Instead of running 42+42=84 steps, circuit-breaker stops after 3 identical calls + 1 final text step (4 total, no Self-Review re-trigger).
      expect(seen).toHaveLength(4)
      expect(seen[3]?.toolChoice).toEqual({ type: "none" })

      // Every JSON schema pattern sent to providers must start with ^ and end with $ (for llama-server grammar compatibility).
      const collectUnanchored = (val: unknown, out: string[] = []): string[] => {
        if (Array.isArray(val)) {
          for (const item of val) collectUnanchored(item, out)
        } else if (typeof val === "object" && val !== null) {
          for (const [k, v] of Object.entries(val)) {
            if (k === "pattern" && typeof v === "string") {
              if (!v.startsWith("^") || !v.endsWith("$")) out.push(v)
            } else {
              collectUnanchored(v, out)
            }
          }
        }
        return out
      }
      expect(collectUnanchored(seen[0]?.tools)).toEqual([])
    }),
  )
})
