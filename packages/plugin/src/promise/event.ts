import type { XallEvent } from "@xall-ai/client"
import type { SelectedEvent, SubscribeOptions } from "@xall-ai/client/promise/api"

type EventType = Exclude<XallEvent["type"], "server.connected">

export interface EventDomain {
  readonly subscribe: <Type extends EventType = EventType>(
    options?: SubscribeOptions<Type>,
  ) => AsyncIterable<SelectedEvent<XallEvent, Type>>
}
