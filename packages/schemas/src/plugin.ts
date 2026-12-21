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
 * such as a plugin hook, saved a document. The renderer reloads the document if it is open.
 */
export type DocumentChangedEvent = {
  projectPath: string
  documentId: string
}
