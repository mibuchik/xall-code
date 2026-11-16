/** @jsxImportSource @opentui/solid */
import { expect, test } from "bun:test"
import { Effort } from "@xall-ai/schema/effort"
import { DialogVariant } from "../../src/component/dialog-variant"
import { model, renderLocal } from "../fixture/local"

test("DialogVariant renders all 7 XaLL effort profiles with metadata when a model exposes them", async () => {
  await using ctx = await renderLocal({
    models: [model("xallmi-lem:latest", [...Effort.EFFORT_ORDER])],
  })

  ctx.dialog.replace(() => <DialogVariant />)
  await ctx.renderOnce()

  const frame = ctx.captureCharFrame()
  expect(frame).toContain("Select effort")
  for (const id of Effort.EFFORT_ORDER) {
    const profile = Effort.PROFILES[id]
    expect(frame).toContain(`${profile.label} (${id})`)
    expect(frame).toContain(profile.badge)
  }

  // Filter and select `over_ultra` to verify selection updates local model variant.
  await ctx.mockInput.typeText("over_ultra")
  await ctx.renderOnce()
  ctx.mockInput.pressEnter()
  await ctx.renderOnce()

  expect(ctx.local.model.variant.current()).toBe("over_ultra")
})

test("LocalProvider initializes megaThink draft from CLI args and supports home -> session transfer", async () => {
  await using ctx = await renderLocal({
    models: [model("xallmi-lem:latest", [...Effort.EFFORT_ORDER])],
    args: { megaThink: true },
  })

  expect(ctx.local.megaThink.draft()).toBe(true)
  expect(ctx.local.megaThink.transferDraftToSession("ses_1")).toBe(true)
  expect(ctx.local.megaThink.draft()).toBe(false)
  expect(ctx.local.megaThink.pendingSessionID()).toBe("ses_1")

  ctx.local.megaThink.restoreDraft("ses_1")
  expect(ctx.local.megaThink.draft()).toBe(true)
  expect(ctx.local.megaThink.pendingSessionID()).toBeUndefined()

  expect(ctx.local.megaThink.toggleDraft()).toBe(false)
  expect(ctx.local.megaThink.draft()).toBe(false)
})
