import { Plugin } from "@xall-ai/plugin/tui"
import { createMermaidCodeBlockRenderer } from "./markdown.js"
import { resolveXallDiagramPalette } from "./palette.js"

export default Plugin.define({
  id: "xall.merman",
  setup(context) {
    context.markdown.registerCodeBlockRenderer(
      "mermaid",
      createMermaidCodeBlockRenderer(context.renderer, () => ({
        colors: resolveXallDiagramPalette(context.theme, context.themeMode),
      })),
    )
  },
})
