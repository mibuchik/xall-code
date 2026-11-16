import type { Plugin } from "@xall-ai/plugin/tui"
import { MegaThink } from "@xall-ai/schema/mega-think"
import { type Accessor, createEffect, createMemo, createSignal, onCleanup, useContext } from "solid-js"
import { LocalContext } from "../../context/local"

/**
 * Tracks `/mega-think` state for either the Home draft (`LocalContext`) or an active session (`xall.mega_think` RPC).
 */
export function createMegaThink(
  context: Plugin.Context,
  sessionID: Accessor<string | undefined>,
): Accessor<boolean> {
  const local = useContext(LocalContext)
  const rpc = context.client.rpc(MegaThink.Definition)
  const [state, setState] = createSignal<MegaThink.State | undefined>(undefined)

  createEffect(() => {
    const id = sessionID()
    setState(undefined)
    if (!id) return
    let active = true
    void rpc
      .get({ sessionID: id })
      .then((value) => {
        if (!active || sessionID() !== id) return
        setState(value ?? undefined)
        if (value !== null) local?.megaThink.clearPending(id)
      })
      .catch(() => {})
    onCleanup(() => {
      active = false
    })
  })

  onCleanup(
    rpc.events.on("changed", (event) => {
      const id = sessionID()
      if (!id || event.data.sessionID !== id) return
      setState(event.data.state ?? undefined)
      local?.megaThink.clearPending(id)
    }),
  )

  return createMemo(() => {
    const id = sessionID()
    if (!id) return local?.megaThink.draft() === true
    if (local?.megaThink.pendingSessionID() === id) return true
    return state()?.enabled === true
  })
}

export function MegaThinkStatus(props: { context: Plugin.Context }) {
  const [hovered, setHovered] = createSignal(false)
  const accent = () =>
    hovered()
      ? props.context.theme.text.base
      : (props.context.theme.text.feedback?.info?.base ?? props.context.theme.text.base)

  return (
    <box
      flexShrink={0}
      onMouseOver={() => setHovered(true)}
      onMouseOut={() => setHovered(false)}
      onMouseUp={() => props.context.keymap.dispatch("mega_think.toggle")}
    >
      <text fg={accent()} wrapMode="none">
        ◈ mega-think
      </text>
    </box>
  )
}
