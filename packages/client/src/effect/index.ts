// TODO: Keep additional network capabilities inside Schema and Protocol as the client grows; /effect must never import
// Core or Server. Preserve these datatype exports so internal model reorganizations do not require caller migrations.
import type { Effect } from "effect"
import type { Xall } from "./client.js"

export * from "./generated/index"
export { Xall } from "./client.js"
export type {
  AgentApi,
  AppApi,
  CommandApi,
  ConfigApi,
  EventApi,
  IntegrationApi,
  ModelApi,
  PluginApi,
  ProviderApi,
  ReferenceApi,
  RpcApi,
  RpcClient,
  WebSearchApi,
  SessionApi,
  SkillApi,
} from "./api.js"
export { Agent } from "@xall-ai/schema/agent"
export { Command } from "@xall-ai/schema/command"
export { Config } from "@xall-ai/schema/config"
export { Credential } from "@xall-ai/schema/credential"
export { Event } from "@xall-ai/schema/event"
export { EventLog } from "@xall-ai/schema/event-log"
export { FileSystem } from "@xall-ai/schema/filesystem"
export { Form } from "@xall-ai/schema/form"
export { Integration } from "@xall-ai/schema/integration"
export { Location } from "@xall-ai/schema/location"
export { Model } from "@xall-ai/schema/model"
export { Permission } from "@xall-ai/schema/permission"
export { PermissionSaved } from "@xall-ai/schema/permission-saved"
export { Project } from "@xall-ai/schema/project"
export { Worktree } from "@xall-ai/schema/worktree"
export { Vcs } from "@xall-ai/schema/vcs"
export { Provider } from "@xall-ai/schema/provider"
export { Pty } from "@xall-ai/schema/pty"
export { Question } from "@xall-ai/schema/question"
export { Reference } from "@xall-ai/schema/reference"
export { WebSearch } from "@xall-ai/schema/websearch"
export { AbsolutePath, RelativePath } from "@xall-ai/schema/schema"
export { Session } from "@xall-ai/schema/session"
export { SessionInbox } from "@xall-ai/schema/session-inbox"
export { SessionMessage } from "@xall-ai/schema/session-message"
export { Skill } from "@xall-ai/schema/skill"
export { Prompt } from "@xall-ai/schema/prompt"
export { PromptInput } from "@xall-ai/schema/prompt-input"
export type { XallEvent } from "@xall-ai/protocol/groups/event"
export type XallClient = Effect.Success<ReturnType<typeof Xall.make>>
