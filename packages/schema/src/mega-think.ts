export * as MegaThink from "./mega-think.js"

import { Schema } from "effect"
import { Rpc } from "./rpc.js"

export interface State extends Schema.Schema.Type<typeof State> {}
export const State = Schema.Struct({
  enabled: Schema.Boolean,
  updatedAt: Schema.Number,
}).annotate({ identifier: "MegaThink.State" })

/**
 * Per-session `/mega-think` toggle RPC. Both TUI (`createMegaThink`) and CLI (`--mega-think`)
 * read and update session state through this definition while the server emits live `changed` updates.
 */
export const Definition = Rpc.define({
  id: "xall.mega_think",
  methods: {
    get: {
      input: Schema.toStandardSchemaV1(Schema.Struct({ sessionID: Schema.String })),
      output: Schema.toStandardSchemaV1(Schema.NullOr(State)),
    },
    set: {
      input: Schema.toStandardSchemaV1(Schema.Struct({ sessionID: Schema.String, enabled: Schema.Boolean })),
      output: Schema.toStandardSchemaV1(State),
    },
  },
  events: {
    changed: {
      schema: Schema.toStandardSchemaV1(Schema.Struct({ sessionID: Schema.String, state: Schema.NullOr(State) })),
    },
  },
})
