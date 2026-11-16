import { Effect } from "effect"
import { define } from "@xall-ai/plugin/effect/plugin"

export const KiloPlugin = define({
  id: "xall.provider.kilo",
  effect: Effect.fn(function* (ctx) {
    yield* ctx.provider.transform((evt) => {
      for (const item of evt.list()) {
        if (item.provider.package !== "@xall-ai/ai/providers/openai-compatible") continue
        if (item.provider.settings?.baseURL !== "https://api.kilo.ai/api/gateway") continue
        evt.update(item.provider.id, (provider) => {
          provider.headers = { ...provider.headers, "HTTP-Referer": "https://xall.local/", "X-Title": "opencode" }
        })
      }
    })
  }),
})
