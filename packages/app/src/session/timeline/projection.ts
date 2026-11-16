import { createReactiveTimelineProjection } from "@xall-ai/session-ui/timeline/projection"

export { reuseTimelineRows } from "@xall-ai/session-ui/timeline/projection"

export function createTimelineProjection(input: Parameters<typeof createReactiveTimelineProjection>[0]) {
  return createReactiveTimelineProjection(input)
}
