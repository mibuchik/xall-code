// The module lists only: `gui()` reads them at build time, so this file imports nothing.

/**
 * The modules a plugin's `./gui-experimental` bundle may require that both processes provide, each its own instance.
 * Main maps `@xall-ai/plugin/gui` to the main SDK and a window maps `@xall-ai/plugin/gui/main` to the window SDK:
 * both export the same `Plugin`, `Store`, `Ipc`, `Contract` and `Registry`, so one definition and contract serve both
 * processes. `@xall-ai/plugin/rpc` is here because a plugin's `./rpc` contract imports it, and its GUI imports that
 * contract.
 */
export const pluginSharedModules = [
  "effect",
  "@xall-ai/plugin/gui",
  "@xall-ai/plugin/gui/main",
  "@xall-ai/plugin/rpc",
  "@xall-ai/schema/rpc",
  "@xall-ai/client",
  "@xall-ai/client/effect",
] as const

/**
 * The modules only a window provides to a plugin's `./gui-experimental` bundle; main gives the bundle an inert
 * placeholder.
 */
export const pluginWindowModules = [
  "solid-js",
  "solid-js/web",
  "solid-js/store",
  "@xall-ai/plugin/gui/file",
  "@xall-ai/plugin/gui/review",
  "@xall-ai/plugin/gui/browser",
  "@xall-ai/client/solid",
] as const

/** A module name in `pluginSharedModules` or `pluginWindowModules`. */
export type PluginModule = (typeof pluginSharedModules)[number] | (typeof pluginWindowModules)[number]
