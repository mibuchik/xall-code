import { ensurePluginRuntime, provides } from "@xall-ai/plugin/runtime"
import { Plugin, PluginContextProvider, usePlugin } from "@xall-ai/plugin/tui"
import { ensureRuntimePluginSupport } from "@opentui/solid/runtime-plugin-support/configure"

ensurePluginRuntime()
ensureRuntimePluginSupport({
  additional: {
    "@xall-ai/plugin/tui": { Plugin, PluginContextProvider, usePlugin },
  },
  preserve: provides,
})
