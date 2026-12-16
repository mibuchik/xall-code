export * as Effort from "./effort.js"

import { Schema } from "effect"

/** Seven ordered compute-budget profiles shared across local XaLL AI models. */
export const EFFORT_ORDER = ["ultra_low", "low", "advanced", "high", "mega", "ultra", "over_ultra"] as const

export type EffortID = (typeof EFFORT_ORDER)[number]

export const EffortID = Schema.Literals(EFFORT_ORDER)

export interface Profile {
  readonly id: EffortID
  readonly label: string
  readonly shortLabel: string
  readonly badge: string
  readonly reasoningEffort: "none" | "minimal" | "medium" | "high" | "max" | "xhigh"
  readonly lemTemperature: number
  readonly ionTemperature: number
  readonly maxTokens: number
  readonly maxSteps: number
  readonly prePlan: boolean
  readonly selfReview: boolean
  readonly nativeThink: boolean
}

export const PROFILES: Readonly<Record<EffortID, Profile>> = {
  ultra_low: {
    id: "ultra_low",
    label: "Ultra Low",
    shortLabel: "u-low",
    badge: "fast, no think",
    reasoningEffort: "none",
    lemTemperature: 0.1,
    ionTemperature: 0.15,
    maxTokens: 1024,
    maxSteps: 8,
    prePlan: false,
    selfReview: false,
    nativeThink: false,
  },
  low: {
    id: "low",
    label: "Low",
    shortLabel: "low",
    badge: "minimal think",
    reasoningEffort: "minimal",
    lemTemperature: 0.15,
    ionTemperature: 0.2,
    maxTokens: 1536,
    maxSteps: 12,
    prePlan: false,
    selfReview: false,
    nativeThink: false,
  },
  advanced: {
    id: "advanced",
    label: "Advanced",
    shortLabel: "adv",
    badge: "balanced",
    reasoningEffort: "medium",
    lemTemperature: 0.2,
    ionTemperature: 0.22,
    maxTokens: 2560,
    maxSteps: 20,
    prePlan: false,
    selfReview: false,
    nativeThink: false,
  },
  high: {
    id: "high",
    label: "High",
    shortLabel: "high",
    badge: "deep think",
    reasoningEffort: "high",
    lemTemperature: 0.2,
    ionTemperature: 0.25,
    maxTokens: 8192,
    maxSteps: 24,
    prePlan: false,
    selfReview: false,
    nativeThink: true,
  },
  mega: {
    id: "mega",
    label: "Mega",
    shortLabel: "mega",
    badge: "pre-plan + high",
    reasoningEffort: "high",
    lemTemperature: 0.18,
    ionTemperature: 0.24,
    maxTokens: 10240,
    maxSteps: 28,
    prePlan: true,
    selfReview: false,
    nativeThink: true,
  },
  ultra: {
    id: "ultra",
    label: "Ultra",
    shortLabel: "ultra",
    badge: "pre-plan + self-review",
    reasoningEffort: "max",
    lemTemperature: 0.18,
    ionTemperature: 0.22,
    maxTokens: 12288,
    maxSteps: 34,
    prePlan: true,
    selfReview: true,
    nativeThink: true,
  },
  over_ultra: {
    id: "over_ultra",
    label: "Over Ultra",
    shortLabel: "over-u",
    badge: "xhigh max budget",
    reasoningEffort: "xhigh",
    lemTemperature: 0.18,
    ionTemperature: 0.2,
    maxTokens: 16384,
    maxSteps: 42,
    prePlan: true,
    selfReview: true,
    nativeThink: true,
  },
}

const ALIASES: Readonly<Record<string, EffortID>> = {
  ultra_low: "ultra_low",
  "ultra-low": "ultra_low",
  ultralow: "ultra_low",
  "u-low": "ultra_low",
  ulow: "ultra_low",
  none: "ultra_low",
  low: "low",
  minimal: "low",
  advanced: "advanced",
  adv: "advanced",
  medium: "advanced",
  high: "high",
  mega: "mega",
  ultra: "ultra",
  over_ultra: "over_ultra",
  "over-ultra": "over_ultra",
  overultra: "over_ultra",
  "over-u": "over_ultra",
  overu: "over_ultra",
  xhigh: "over_ultra",
}

/** Type guard matching one of the seven canonical effort identifiers. */
export function isEffortID(value: string | undefined): value is EffortID {
  return value !== undefined && Object.hasOwn(PROFILES, value)
}

/** Normalizes CLI/UI effort aliases (`ultra-low`, `u-low`, `adv`, `over-ultra`) to a canonical EffortID. */
export function normalizeEffortID(raw: string): EffortID | undefined {
  const key = raw.trim().toLowerCase().replace(/\s+/g, "_")
  return Object.hasOwn(ALIASES, key) ? ALIASES[key] : undefined
}

/** Checks whether a model's variant list exposes the XaLL 7-effort profile set. */
export function hasAllEffortVariants(variants: readonly string[]): boolean {
  const set = new Set(variants)
  return EFFORT_ORDER.every((id) => set.has(id))
}

export interface EffectiveProfile {
  readonly id: EffortID
  readonly reasoningEffort: Profile["reasoningEffort"]
  readonly temperature: number
  readonly maxTokens: number
  readonly maxSteps: number
  readonly prePlan: boolean
  readonly selfReview: boolean
  readonly megaThink: boolean
}

const MEGA_THINK_MIN_TOKENS = 16384
const MEGA_THINK_MIN_STEPS = 34
const ION_FAST_MIN_TOKENS = 3072
const ION_DEEP_MIN_TOKENS = 8192

/**
 * Resolves runtime execution parameters for an active effort variant and/or `/mega-think` toggle.
 * Returns `undefined` when neither a XaLL effort variant nor `/mega-think` is active.
 */
export function resolveEffective(input: {
  readonly variant?: string
  readonly modelID?: string
  readonly megaThink?: boolean
}): EffectiveProfile | undefined {
  const megaThink = input.megaThink === true
  const hasEffort = isEffortID(input.variant)
  if (!hasEffort && !megaThink) return undefined

  const base = hasEffort ? PROFILES[input.variant] : PROFILES.high
  const isIon = (input.modelID ?? "").toLowerCase().includes("ion")
  const baseTemp = isIon ? base.ionTemperature : base.lemTemperature
  const baseMaxTokens = isIon
    ? Math.max(base.maxTokens, base.nativeThink ? ION_DEEP_MIN_TOKENS : ION_FAST_MIN_TOKENS)
    : base.maxTokens

  if (!megaThink) {
    return {
      id: base.id,
      reasoningEffort: base.reasoningEffort,
      temperature: baseTemp,
      maxTokens: baseMaxTokens,
      maxSteps: base.maxSteps,
      prePlan: base.prePlan,
      selfReview: base.selfReview,
      megaThink: false,
    }
  }

  return {
    id: base.id,
    reasoningEffort: "xhigh",
    temperature: Math.min(baseTemp, isIon ? 0.2 : 0.18),
    maxTokens: Math.max(baseMaxTokens, MEGA_THINK_MIN_TOKENS),
    maxSteps: Math.max(base.maxSteps, MEGA_THINK_MIN_STEPS),
    prePlan: true,
    selfReview: true,
    megaThink: true,
  }
}
