import { NodeFileSystem } from "@effect/platform-node"
import { compile, emitEffectImported, emitEffectShape, emitPromise, write } from "@xall-ai/httpapi-codegen"
import {
  ClientApi,
  clientNamespace,
  effectOmitEndpoints,
  groupNames,
  promiseOmitEndpoints,
} from "@xall-ai/protocol/client"
import { Agent } from "@xall-ai/schema/agent"
import { Artifact } from "@xall-ai/schema/artifact"
import { Command } from "@xall-ai/schema/command"
import { Config } from "@xall-ai/schema/config"
import { Credential } from "@xall-ai/schema/credential"
import { Event } from "@xall-ai/schema/event"
import { EventLog } from "@xall-ai/schema/event-log"
import { FileDiff } from "@xall-ai/schema/file-diff"
import { FileSystem } from "@xall-ai/schema/filesystem"
import { Form } from "@xall-ai/schema/form"
import { Generate } from "@xall-ai/schema/generate"
import { Instruction } from "@xall-ai/schema/instruction"
import { InstructionEntry } from "@xall-ai/schema/instruction-entry"
import { Integration } from "@xall-ai/schema/integration"
import { Job } from "@xall-ai/schema/job"
import { Location } from "@xall-ai/schema/location"
import { Mcp } from "@xall-ai/schema/mcp"
import { Model } from "@xall-ai/schema/model"
import { Money } from "@xall-ai/schema/money"
import { Permission } from "@xall-ai/schema/permission"
import { PermissionSaved } from "@xall-ai/schema/permission-saved"
import { Plugin } from "@xall-ai/schema/plugin"
import { Project } from "@xall-ai/schema/project"
import { Worktree } from "@xall-ai/schema/worktree"
import { AgentAttachment, FileAttachment, Prompt, PromptMention } from "@xall-ai/schema/prompt"
import { PromptInput } from "@xall-ai/schema/prompt-input"
import { Provider } from "@xall-ai/schema/provider"
import { Pty } from "@xall-ai/schema/pty"
import { PtyTicket } from "@xall-ai/schema/pty-ticket"
import { Question } from "@xall-ai/schema/question"
import { Reference } from "@xall-ai/schema/reference"
import { AbsolutePath, RelativePath } from "@xall-ai/schema/schema"
import { Schedule } from "@xall-ai/schema/schedule"
import { Session } from "@xall-ai/schema/session"
import { SessionMessage } from "@xall-ai/schema/session-message"
import { SessionInbox } from "@xall-ai/schema/session-inbox"
import { Shell } from "@xall-ai/schema/shell"
import { Skill } from "@xall-ai/schema/skill"
import { Snapshot } from "@xall-ai/schema/snapshot"
import { UsageLimits } from "@xall-ai/schema/usage-limits"
import { Vcs } from "@xall-ai/schema/vcs"
import { WebSearch } from "@xall-ai/schema/websearch"
import { Workspace } from "@xall-ai/schema/workspace"
import { Effect, Schema } from "effect"
import { fileURLToPath } from "url"

const promiseContract = compile(ClientApi, {
  groupNames,
  omitEndpoints: promiseOmitEndpoints,
  namespace: clientNamespace,
  aliases: true,
})
const effectContract = compile(ClientApi, {
  groupNames,
  omitEndpoints: effectOmitEndpoints,
  namespace: clientNamespace,
  aliases: true,
})
const effectTypeReferences = [
  ...namespaceTypes("Agent", "@xall-ai/schema/agent", Agent),
  ...namespaceTypes("Artifact", "@xall-ai/schema/artifact", Artifact),
  ...namespaceTypes("Command", "@xall-ai/schema/command", Command),
  ...namespaceTypes("Config", "@xall-ai/schema/config", Config),
  ...namespaceTypes("Credential", "@xall-ai/schema/credential", Credential),
  ...namespaceTypes("Event", "@xall-ai/schema/event", Event),
  ...namespaceTypes("EventLog", "@xall-ai/schema/event-log", EventLog),
  ...namespaceTypes("FileDiff", "@xall-ai/schema/file-diff", FileDiff),
  ...namespaceTypes("FileSystem", "@xall-ai/schema/filesystem", FileSystem),
  ...namespaceTypes("Form", "@xall-ai/schema/form", Form),
  ...namespaceTypes("Generate", "@xall-ai/schema/generate", Generate),
  ...namespaceTypes("Instruction", "@xall-ai/schema/instruction", Instruction),
  ...namespaceTypes("InstructionEntry", "@xall-ai/schema/instruction-entry", InstructionEntry),
  ...namespaceTypes("Integration", "@xall-ai/schema/integration", Integration),
  ...namespaceTypes("Job", "@xall-ai/schema/job", Job),
  typeReference("Location.PublicRef", "@xall-ai/schema/location", Location.PublicRef),
  typeReference("Location.PublicInfo", "@xall-ai/schema/location", Location.PublicInfo),
  ...namespaceTypes("Mcp", "@xall-ai/schema/mcp", Mcp),
  ...namespaceTypes("Model", "@xall-ai/schema/model", Model),
  ...namespaceTypes("Money", "@xall-ai/schema/money", Money),
  ...namespaceTypes("Permission", "@xall-ai/schema/permission", Permission),
  ...namespaceTypes("PermissionSaved", "@xall-ai/schema/permission-saved", PermissionSaved),
  ...namespaceTypes("Plugin", "@xall-ai/schema/plugin", Plugin),
  ...namespaceTypes("Project", "@xall-ai/schema/project", Project),
  ...namespaceTypes("Worktree", "@xall-ai/schema/worktree", Worktree),
  ...namespaceTypes("PromptInput", "@xall-ai/schema/prompt-input", PromptInput),
  ...namespaceTypes("Provider", "@xall-ai/schema/provider", Provider),
  ...namespaceTypes("Pty", "@xall-ai/schema/pty", Pty),
  ...namespaceTypes("PtyTicket", "@xall-ai/schema/pty-ticket", PtyTicket),
  ...namespaceTypes("Question", "@xall-ai/schema/question", Question),
  ...namespaceTypes("Reference", "@xall-ai/schema/reference", Reference),
  ...namespaceTypes("Schedule", "@xall-ai/schema/schedule", Schedule),
  ...namespaceTypes("Session", "@xall-ai/schema/session", Session),
  ...namespaceTypes("SessionMessage", "@xall-ai/schema/session-message", SessionMessage),
  ...namespaceTypes("SessionInbox", "@xall-ai/schema/session-inbox", SessionInbox),
  ...namespaceTypes("Shell", "@xall-ai/schema/shell", Shell),
  ...namespaceTypes("Skill", "@xall-ai/schema/skill", Skill),
  ...namespaceTypes("Snapshot", "@xall-ai/schema/snapshot", Snapshot),
  ...namespaceTypes("UsageLimits", "@xall-ai/schema/usage-limits", UsageLimits),
  ...namespaceTypes("Vcs", "@xall-ai/schema/vcs", Vcs),
  ...namespaceTypes("WebSearch", "@xall-ai/schema/websearch", WebSearch),
  ...namespaceTypes("Workspace", "@xall-ai/schema/workspace", Workspace),
  typeReference("Prompt", "@xall-ai/schema/prompt", Prompt),
  typeReference("PromptMention", "@xall-ai/schema/prompt", PromptMention),
  typeReference("FileAttachment", "@xall-ai/schema/prompt", FileAttachment),
  typeReference("AgentAttachment", "@xall-ai/schema/prompt", AgentAttachment),
  typeReference("AbsolutePath", "@xall-ai/schema/schema", AbsolutePath),
  typeReference("RelativePath", "@xall-ai/schema/schema", RelativePath),
]

await Effect.runPromise(
  Effect.all(
    [
      write(
        emitPromise(promiseContract, {
          mutableOutputs: true,
        }),
        fileURLToPath(new URL("../src/promise/generated", import.meta.url)),
      ),
      write(
        emitEffectImported(effectContract, {
          module: "../../contract",
          api: "ClientApi",
          shapeModule: "../api/api.js",
        }),
        fileURLToPath(new URL("../src/effect/generated", import.meta.url)),
      ),
      write(
        emitEffectShape(effectContract, {
          typeReferences: effectTypeReferences,
          outputTypes: {
            "event.subscribe": {
              name: "XallEvent",
              import: 'import type { XallEvent } from "@xall-ai/protocol/groups/event"',
            },
          },
        }),
        fileURLToPath(new URL("../src/effect/api", import.meta.url)),
      ),
    ],
    { concurrency: 3, discard: true },
  ).pipe(Effect.provide(NodeFileSystem.layer)),
)

function namespaceTypes(namespace: string, module: string, values: object) {
  return Object.entries(values).flatMap(([name, schema]) =>
    Schema.isSchema(schema) ? [typeReference(`${namespace}.${name}`, module, schema)] : [],
  )
}

function typeReference(name: string, module: string, schema: Schema.Top) {
  return {
    schema,
    name,
    import: `import type { ${name.split(".")[0]} } from ${JSON.stringify(module)}`,
  }
}
