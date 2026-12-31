import type { PluginHook, PluginPermission } from './generated/types.generated'

export const pluginPermissions = {
  projectRead: 'project.read',
  projectWrite: 'project.write',
  exportRead: 'export.read',
  exportWrite: 'export.write',
  citationsWrite: 'citations.write',
  logsRead: 'logs.read'
} as const satisfies Record<string, PluginPermission>

export const pluginHooks = {
  onProjectOpen: 'onProjectOpen',
  onDocumentSave: 'onDocumentSave',
  onExportProfileLoaded: 'onExportProfileLoaded',
  onExportBeforeWrite: 'onExportBeforeWrite'
} as const satisfies Record<string, PluginHook>

/**
 * Sent by the main process on the `document:changed` channel when something other than the editor,
 * a plugin hook or an AI assistant, saved a document. The renderer reloads the document if it is open.
 */
export type DocumentChangedEvent = {
  projectPath: string
  documentId: string
  source: 'plugin' | 'assistant'
  /** The title or the text changed; otherwise only the details of the page did. */
  textChanged: boolean
}

/**
 * Sent on the `project:changed` channel when an AI assistant changed a project: pages added or saved,
 * or a new version in the Timeline.
 */
export type ProjectChangedEvent = {
  projectPath: string
  documentIds: string[]
  /** The title or the text of those pages changed, not only their details. */
  textChanged: boolean
}
