import type { FileSystem } from "@xall-ai/core/filesystem"
import { Bus } from "@xall-ai/core/bus"
import { Image } from "@xall-ai/core/image"
import { LocationServiceMap } from "@xall-ai/core/location-service-map"
import type { LocationServices } from "@xall-ai/core/location-services"
import { Plugin } from "@xall-ai/core/plugin"
import { PluginHooks } from "@xall-ai/core/plugin/hooks"
import { Skill } from "@xall-ai/core/skill"
import type { Location } from "@xall-ai/schema/location"
import { makeGlobalNode } from "@xall-ai/util/effect/app-node"
import { LayerNode } from "@xall-ai/util/effect/layer-node"
import { Effect, Layer, LayerMap } from "effect"

// Plain-prompt unit fixtures use virtual directories.
export const promptLocationNode = makeGlobalNode({
  service: LocationServiceMap.Service,
  layer: Layer.effect(
    LocationServiceMap.Service,
    Effect.gen(function* () {
      const bus = yield* Bus.Service
      return yield* LayerMap.make(
        (_ref: Location.Ref) =>
          LayerNode.compile(LayerNode.group([PluginHooks.node, Image.node, Skill.node, Plugin.node]), {
            replacements: [
              Bus.node.replace(Layer.succeed(Bus.Service, bus)),
              Plugin.node.replace(Layer.mock(Plugin.Service, { awaitActivation: Effect.void })),
            ],
          }) as unknown as Layer.Layer<LocationServices, FileSystem.DirectoryNotFoundError>,
      )
    }),
  ),
  deps: [Bus.node],
})
