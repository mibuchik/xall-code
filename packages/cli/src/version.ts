import { Option, Schema } from "effect"

declare const XALL_VERSION: string
declare const XALL_CHANNEL: string
declare const XALL_ARTIFACT: string
declare const XALL_RELEASE_HIGHLIGHTS: string

const version = typeof XALL_VERSION === "string" ? XALL_VERSION : "local"
const channel = typeof XALL_CHANNEL === "string" ? XALL_CHANNEL : "local"
const artifact = typeof XALL_ARTIFACT === "string" ? XALL_ARTIFACT : "cli"
// Stable release builds embed the release notes' Highlights; every other build has none.
const highlights =
  typeof XALL_RELEASE_HIGHLIGHTS === "string"
    ? Option.getOrElse(
        Schema.decodeUnknownOption(
          Schema.fromJsonString(Schema.Array(Schema.Struct({ title: Schema.String, body: Schema.String }))),
        )(XALL_RELEASE_HIGHLIGHTS),
        () => [],
      )
    : []

export {
  version as XALL_VERSION,
  channel as XALL_CHANNEL,
  artifact as XALL_ARTIFACT,
  highlights as XALL_HIGHLIGHTS,
}
export const XALL_LOCAL = channel === "local"
