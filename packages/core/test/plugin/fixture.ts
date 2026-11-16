import { Agent } from "@xall-ai/core/agent"
import { App } from "@xall-ai/core/app"
import { Artifact } from "@xall-ai/core/artifact"
import { AISDK } from "@xall-ai/core/aisdk"
import { Command } from "@xall-ai/core/command"
import { Config } from "@xall-ai/core/config"
import { Credential } from "@xall-ai/core/credential"
import { Database } from "@xall-ai/core/database/database"
import { Environment } from "@xall-ai/core/environment/index"
import { FileAccess } from "@xall-ai/core/file-access"
import { Flag } from "@xall-ai/core/flag"
import { LayerNodePlatform } from "@xall-ai/util/effect/app-node-platform"
import { AppProcess } from "@xall-ai/util/process"
import { LayerNode } from "@xall-ai/util/effect/layer-node"
import { Bus } from "@xall-ai/core/bus"
import { FileSystem } from "@xall-ai/core/filesystem"
import { FSUtil } from "@xall-ai/util/fs-util"
import { Global } from "@xall-ai/util/global"
import { Form } from "@xall-ai/core/form"
import { Generate } from "@xall-ai/core/generate"
import { InstructionDiscovery } from "@xall-ai/core/instruction-discovery"
import { Integration } from "@xall-ai/core/integration"
import { Job } from "@xall-ai/core/job"
import { KV } from "@xall-ai/core/kv"
import { Location } from "@xall-ai/core/location"
import { Mcp } from "@xall-ai/core/mcp/index"
import { Model } from "@xall-ai/core/model"
import { Npm } from "@xall-ai/util/npm"
import { Plugin } from "@xall-ai/core/plugin"
import { PluginHooks } from "@xall-ai/core/plugin/hooks"
import { Provider } from "@xall-ai/core/provider"
import { Session } from "@xall-ai/core/session"
import { SharedCache } from "@xall-ai/core/shared-cache"
import { InstructionEntry } from "@xall-ai/core/session/instruction-entry"
import { PersistentPty } from "@xall-ai/core/persistent-pty"
import { LocationServiceMap } from "@xall-ai/core/location-service-map"
import { AppNodeBuilder } from "@xall-ai/core/effect/app-node-builder"
import { Permission } from "@xall-ai/core/permission"
import { Reference } from "@xall-ai/core/reference"
import { Rpc } from "@xall-ai/core/rpc"
import { Skill } from "@xall-ai/core/skill"
import { SkillDiscovery } from "@xall-ai/core/skill/discovery"
import { Watcher } from "@xall-ai/core/filesystem/watcher"
import { Tool } from "@xall-ai/core/tool"
import { Vcs } from "@xall-ai/core/vcs"
import { WebSearch } from "@xall-ai/core/websearch"
import { Worktree } from "@xall-ai/core/worktree"
import { WorktreeStrategies } from "@xall-ai/core/worktree/strategies"
import { Effect, Layer } from "effect"
import { tempLocationLayer } from "../fixture/location"
import { emptyMcpLayer } from "../fixture/mcp"
import { offlineModels } from "../fixture/models"

const npmLayer = Layer.succeed(
  Npm.Service,
  Npm.Service.of({
    add: (name) => Effect.succeed({ directory: "", name }),
    resolve: (name) => Effect.succeed({ directory: "", name }),
    check: () => Effect.succeed(false),
    update: (name) => Effect.succeed({ directory: "", name }),
    which: () => Effect.undefined,
  }),
)

const generateLayer = Layer.succeed(
  Generate.Service,
  Generate.Service.of({
    text: () => Effect.succeed(""),
    image: () => Effect.die("unused"),
    decisions: () => Effect.die("unused"),
  }),
)

const configLayer = Config.testLayer()

const permissionLayer = Layer.succeed(
  Permission.Service,
  Permission.Service.of({
    close: Effect.void,
    ask: (input) => Effect.succeed({ id: input.id ?? Permission.ID.create(), effect: "ask" }),
    assert: () => Effect.void,
    assertNotDenied: () => Effect.void,
    allows: () => Effect.succeed(false),
    reply: () => Effect.void,
    get: () => Effect.succeed(undefined),
    forSession: () => Effect.succeed([]),
    list: () => Effect.succeed([]),
  }),
)

export const makePluginTestLayer = (permission = permissionLayer, generate = generateLayer) =>
  AppNodeBuilder.build(
    LayerNode.group([
      App.node,
      AppProcess.node,
      FileSystem.node,
      FSUtil.node,
      Location.node,
      Npm.node,
      Credential.node,
      Config.node,
      Flag.node,
      Database.node,
      Environment.node,
      FileAccess.node,
      Global.node,
      Bus.node,
      Form.node,
      Generate.node,
      LayerNodePlatform.httpClient,
      Plugin.node,
      Agent.node,
      Artifact.node,
      AISDK.node,
      Provider.node,
      Model.node,
      Command.node,
      InstructionDiscovery.node,
      Integration.node,
      Job.node,
      KV.node,
      Mcp.node,
      Session.node,
      SharedCache.node,
      InstructionEntry.node,
      PersistentPty.node,
      LocationServiceMap.node,
      Permission.node,
      PluginHooks.node,
      Reference.node,
      Rpc.node,
      Skill.node,
      SkillDiscovery.node,
      Tool.node,
      Vcs.node,
      Watcher.node,
      WebSearch.node,
      Worktree.node,
      WorktreeStrategies.node,
    ]),
    [
      Location.node.replace(tempLocationLayer),
      Npm.node.replace(npmLayer),
      Config.node.replace(configLayer),
      Mcp.node.replace(emptyMcpLayer),
      Generate.node.replace(generate),
      Permission.node.replace(permission),
      offlineModels,
    ],
  ).pipe(Layer.provideMerge(configLayer))

export const PluginTestLayer = makePluginTestLayer()
