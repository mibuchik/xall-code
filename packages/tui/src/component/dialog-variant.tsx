import { Effort } from "@xall-ai/schema/effort"
import { createMemo } from "solid-js"
import { useLocal } from "../context/local"
import { DialogSelect } from "../ui/dialog-select"
import { useDialog } from "../ui/dialog"
import { useNewDesigns } from "../config"

export function DialogVariant() {
  const local = useLocal()
  const dialog = useDialog()
  const newDesigns = useNewDesigns()

  const variants = createMemo(() => local.model.variant.list())
  const isEffort = createMemo(() => Effort.hasAllEffortVariants(variants()))

  const options = createMemo(() => {
    const resetOption = {
      value: "default",
      title: "Default",
      description: isEffort() ? "agent / config default" : undefined,
      onSelect: () => {
        dialog.clear()
        local.model.variant.set(undefined)
      },
    }

    if (!isEffort()) {
      return [
        resetOption,
        ...variants()
          .filter((variant) => variant !== "default")
          .map((variant) => ({
            value: variant,
            title: variant,
            onSelect: () => {
              dialog.clear()
              local.model.variant.set(variant)
            },
          })),
      ]
    }

    const effortOptions = Effort.EFFORT_ORDER.map((id) => {
      const profile = Effort.PROFILES[id]
      return {
        value: id,
        title: `${profile.label} (${id})`,
        description: profile.badge,
        footer: `${profile.maxSteps} steps`,
        onSelect: () => {
          dialog.clear()
          local.model.variant.set(id)
        },
      }
    })

    const extra = variants()
      .filter((variant) => variant !== "default" && !Effort.isEffortID(variant))
      .map((variant) => ({
        value: variant,
        title: variant,
        onSelect: () => {
          dialog.clear()
          local.model.variant.set(variant)
        },
      }))

    return [resetOption, ...effortOptions, ...extra]
  })

  return (
    <DialogSelect<string>
      options={options()}
      title={isEffort() ? "Select effort" : "Select variant"}
      renderFilter={!newDesigns()}
      current={local.model.variant.current() ?? "default"}
      flat={true}
    />
  )
}
