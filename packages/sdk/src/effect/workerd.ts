export * as XallWorkerd from "./workerd"

import { Layer } from "effect"
import type { Config, Scope } from "effect"
import { WorkerdProfile } from "../internal/workerd"
import { Xall } from "./opencode"

export type Configuration = WorkerdProfile.Configuration

export interface CreateOptions<R = never> extends WorkerdProfile.Options {
  readonly log?: Xall.CreateOptions["log"]
  readonly plugins?: Xall.CreateOptions["plugins"]
  readonly workspaceProviders?: Xall.CreateOptions["workspaceProviders"]
  readonly instances?: Xall.CreateOptions<R>["instances"]
}

export const create = <R = never>({ log, plugins, workspaceProviders, instances, ...options }: CreateOptions<R>) => {
  const profile = WorkerdProfile.make(options)
  return Xall.create(
    { ...profile.options, log, plugins, workspaceProviders, instances },
    { overrides: profile.replacements },
  )
}

export const layer = <R = never>(
  options: CreateOptions<R>,
): Layer.Layer<Xall.Service, Config.ConfigError | Error, Exclude<R, Scope.Scope>> =>
  Layer.effect(Xall.Service, create(options))

export type Interface = Xall.Interface
export type Requirements = Scope.Scope
