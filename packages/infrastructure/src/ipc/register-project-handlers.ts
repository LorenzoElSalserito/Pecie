import { ipcMain } from 'electron'

import type { IpcContractMap, LoadDocumentsResponse } from '@pecie/schemas'

import { AppSettingsService } from '../app/app-settings-service'
import { CitationService } from '../citations/citation-service'
import { ExpertToolsService } from '../expert/expert-tools'
import { HistoryService } from '../history/history-service'
import { AppLoggerService } from '../logging/app-logger-service'
import { AssistantAccessStore } from '../mcp/access'
import { PluginService } from '../plugins/plugin-service'
import { normalizeExternalImages } from '../project/external-images'
import { ProjectLock } from '../project/project-lock'
import { inspectProjectHealth, recoverProject } from '../project/project-recovery'
import { ProjectService } from '../project/project-service'
import { ResearchService } from '../research/research-service'
import { SavedSearchService } from '../search/saved-searches'
import { ShareService } from '../share/share-service'
import { TemplatePackService } from '../template-packs/template-pack-service'

export function registerProjectHandlers(
  projectService: ProjectService,
  citationService: CitationService,
  researchService: ResearchService,
  shareService: ShareService,
  historyService: HistoryService,
  appSettingsService: AppSettingsService,
  pluginService: PluginService,
  templatePackService: TemplatePackService,
  projectLock: ProjectLock,
  assistantAccess: AssistantAccessStore,
  logger: AppLoggerService
): void {
  ipcMain.handle(
    'project:create',
    async (_event, payload: IpcContractMap['project:create']['request']) => {
      const response = await projectService.createProject(
        payload,
        payload.packStructure &&
          (await templatePackService.projectStructure(payload.packStructure, payload.language))
      )
      // A new project in the place of a shared one is not that project.
      await assistantAccess.set(response.projectPath, 'off')
      await appSettingsService.rememberProject(response.projectPath)
      await logger.log({
        level: 'info',
        category: 'project',
        event: 'project-create-ipc',
        message: 'Renderer requested project creation.',
        context: {
          projectPath: response.projectPath
        }
      })
      return response
    }
  )

  ipcMain.handle(
    'project:open',
    async (_event, payload: IpcContractMap['project:open']['request']) => {
      const response = await projectService.openProject(payload)
      await historyService.initialize(response.projectPath)
      await appSettingsService.rememberProject(response.projectPath)
      // After the project is on the screen: until then the search finds the pages.
      void projectService.indexAttachments(response.projectPath).catch(() => undefined)
      const pluginResponse = await pluginService.runHookPipeline({
        hook: 'onProjectOpen',
        payload: {
          projectPath: response.projectPath,
          manifest: {
            projectId: response.manifest.projectId,
            title: response.manifest.title
          },
          project: {
            title: response.project.title,
            documentKind: response.project.documentKind,
            defaultLanguage: response.project.defaultLanguage
          }
        }
      })
      await logger.log({
        level: pluginResponse.diagnostics.length > 0 ? 'warn' : 'info',
        category: 'project',
        event: 'project-open-ipc',
        message: 'Renderer requested project open.',
        context: {
          projectPath: response.projectPath,
          pluginResultCount: pluginResponse.results.length,
          pluginDiagnosticCount: pluginResponse.diagnostics.length
        }
      })
      return response
    }
  )

  ipcMain.handle('project:refresh', async (_event, payload: IpcContractMap['project:refresh']['request']) =>
    projectService.refreshProject(payload)
  )

  ipcMain.handle(
    'project:loadDocuments',
    async (_event, { projectPath }: IpcContractMap['project:loadDocuments']['request']): Promise<LoadDocumentsResponse> => ({
      documents: (await projectService.loadDocuments(projectPath)).documents
    })
  )

  ipcMain.handle(
    'document:load',
    async (_event, payload: IpcContractMap['document:load']['request']) => projectService.loadDocument(payload)
  )

  ipcMain.handle(
    'document:save',
    async (_event, payload: IpcContractMap['document:save']['request']) => {
      const response = await projectService.saveDocument(payload)
      await appSettingsService.rememberProject(payload.projectPath)
      const pluginResponse = await pluginService.runHookPipeline({
        hook: 'onDocumentSave',
        payload: {
          projectPath: payload.projectPath,
          document: {
            documentId: response.document.documentId,
            title: response.document.title,
            path: response.document.path
          },
          saveMode: payload.saveMode ?? 'manual',
          savedAt: response.savedAt
        }
      })
      await logger.log({
        level: pluginResponse.diagnostics.length > 0 ? 'warn' : 'info',
        category: 'project',
        event: 'project-touched',
        message: 'Project recency updated after document save.',
        context: {
          projectPath: payload.projectPath,
          documentId: payload.documentId,
          pluginResultCount: pluginResponse.results.length,
          pluginDiagnosticCount: pluginResponse.diagnostics.length
        }
      })
      return response
    }
  )

  ipcMain.handle(
    'citations:loadLibrary',
    async (_event, payload: IpcContractMap['citations:loadLibrary']['request']) => citationService.loadLibrary(payload)
  )

  ipcMain.handle(
    'citations:suggest',
    async (_event, payload: IpcContractMap['citations:suggest']['request']) => citationService.suggest(payload)
  )

  ipcMain.handle(
    'citations:listProfiles',
    async (_event, payload: IpcContractMap['citations:listProfiles']['request']) => citationService.listProfiles(payload)
  )

  ipcMain.handle(
    'citations:saveProfile',
    async (_event, payload: IpcContractMap['citations:saveProfile']['request']) => citationService.saveProfile(payload)
  )

  ipcMain.handle(
    'citations:setDefaultProfile',
    async (_event, payload: IpcContractMap['citations:setDefaultProfile']['request']) =>
      citationService.setDefaultProfile(payload)
  )

  ipcMain.handle(
    'research:listNotes',
    async (_event, payload: IpcContractMap['research:listNotes']['request']) => researchService.listResearchNotes(payload)
  )

  ipcMain.handle(
    'research:createNote',
    async (_event, payload: IpcContractMap['research:createNote']['request']) => researchService.createResearchNote(payload)
  )

  ipcMain.handle(
    'research:listPdfLibrary',
    async (_event, payload: IpcContractMap['research:listPdfLibrary']['request']) => researchService.listPdfLibrary(payload)
  )

  ipcMain.handle(
    'research:importPdf',
    async (_event, payload: IpcContractMap['research:importPdf']['request']) => researchService.importPdf(payload)
  )

  ipcMain.handle(
    'research:getGraph',
    async (_event, payload: IpcContractMap['research:getGraph']['request']) => researchService.getResearchGraph(payload)
  )

  ipcMain.handle(
    'research:createLink',
    async (_event, payload: IpcContractMap['research:createLink']['request']) => researchService.createLink(payload)
  )

  ipcMain.handle(
    'share:previewPackage',
    async (_event, payload: IpcContractMap['share:previewPackage']['request']) => shareService.previewPackage(payload)
  )

  ipcMain.handle(
    'share:createPackage',
    async (_event, payload: IpcContractMap['share:createPackage']['request']) => shareService.createPackage(payload)
  )

  ipcMain.handle(
    'share:importPackage',
    async (_event, payload: IpcContractMap['share:importPackage']['request']) => shareService.importPackage(payload)
  )

  ipcMain.handle(
    'history:createCheckpoint',
    async (_event, payload: IpcContractMap['history:createCheckpoint']['request']) => historyService.createCheckpoint(payload)
  )

  ipcMain.handle(
    'history:createMilestone',
    async (_event, payload: IpcContractMap['history:createMilestone']['request']) => historyService.createMilestone(payload)
  )

  ipcMain.handle(
    'history:listTimeline',
    async (_event, payload: IpcContractMap['history:listTimeline']['request']) => historyService.listTimeline(payload)
  )

  ipcMain.handle(
    'history:repairTimeline',
    async (_event, payload: IpcContractMap['history:repairTimeline']['request']) => historyService.repairTimeline(payload)
  )

  ipcMain.handle(
    'history:diffDocument',
    async (_event, payload: IpcContractMap['history:diffDocument']['request']) => projectService.diffDocument(payload)
  )

  ipcMain.handle(
    'history:restoreDocument',
    async (_event, payload: IpcContractMap['history:restoreDocument']['request']) => projectService.restoreDocument(payload)
  )

  ipcMain.handle(
    'history:restoreSelection',
    async (_event, payload: IpcContractMap['history:restoreSelection']['request']) => projectService.restoreSelection(payload)
  )

  ipcMain.handle(
    'binder:add-node',
    async (_event, payload: IpcContractMap['binder:add-node']['request']) => projectService.addBinderNode(payload)
  )

  ipcMain.handle(
    'binder:move-node',
    async (_event, payload: IpcContractMap['binder:move-node']['request']) => projectService.moveBinderNode(payload)
  )

  ipcMain.handle(
    'binder:delete-node',
    async (_event, payload: IpcContractMap['binder:delete-node']['request']) => projectService.deleteBinderNode(payload)
  )

  ipcMain.handle(
    'binder:absorb-node',
    async (_event, payload: IpcContractMap['binder:absorb-node']['request']) => projectService.absorbBinderNode(payload)
  )

  ipcMain.handle(
    'search:query',
    async (_event, payload: IpcContractMap['search:query']['request']) => projectService.searchDocuments(payload)
  )

  ipcMain.handle(
    'attachment:list',
    async (_event, payload: IpcContractMap['attachment:list']['request']) => projectService.listAttachments(payload)
  )

  ipcMain.handle(
    'attachment:import',
    async (_event, payload: IpcContractMap['attachment:import']['request']) => {
      const response = await projectService.importAttachments(payload)
      await appSettingsService.rememberProject(payload.projectPath)
      await logger.log({
        level: response.imported.length > 0 ? 'info' : 'warn',
        category: 'project',
        event: 'attachment-import-ipc',
        message: 'Renderer requested attachment import.',
        context: {
          projectPath: payload.projectPath,
          importedCount: response.imported.length,
          skippedCount: response.skipped.length
        }
      })
      return response
    }
  )

  ipcMain.handle(
    'attachment:preview',
    async (_event, payload: IpcContractMap['attachment:preview']['request']) => projectService.getAttachmentPreview(payload)
  )

  ipcMain.handle(
    'attachment:read-bytes',
    async (_event, payload: IpcContractMap['attachment:read-bytes']['request']) => projectService.readAttachmentBytes(payload)
  )

  ipcMain.handle(
    'image:import-asset',
    async (_event, payload: IpcContractMap['image:import-asset']['request']) => {
      const response = await projectService.importImageAsset(payload)
      await logger.log({
        level: 'info',
        category: 'project',
        event: 'image-import-ipc',
        message: 'Image asset imported via IPC.',
        context: {
          projectPath: payload.projectPath,
          deduplicated: response.deduplicated,
          assetPath: response.asset.relativePath
        }
      })
      return response
    }
  )

  ipcMain.handle(
    'project:archive',
    async (_event, payload: IpcContractMap['project:archive']['request']) => {
      const response = await projectService.archiveProject(payload)
      await appSettingsService.archiveProject(payload.projectPath, response.projectPath)
      await assistantAccess.set(payload.projectPath, 'off')
      return response
    }
  )

  ipcMain.handle(
    'project:restore',
    async (_event, payload: IpcContractMap['project:restore']['request']) => {
      const response = await projectService.restoreProject(payload)
      await appSettingsService.restoreProject(payload.projectPath, response.projectPath)
      return response
    }
  )

  ipcMain.handle(
    'project:delete',
    async (_event, payload: IpcContractMap['project:delete']['request']) => {
      const response = await projectService.deleteProject(payload)
      await appSettingsService.removeProject(payload.projectPath)
      await assistantAccess.set(payload.projectPath, 'off')
      return response
    }
  )

  ipcMain.handle('document:updateMetadata', async (_event, payload: IpcContractMap['document:updateMetadata']['request']) =>
    projectService.updateDocumentMetadata(payload)
  )

  ipcMain.handle('media:normalizeExternalImages', async (_event, payload: IpcContractMap['media:normalizeExternalImages']['request']) =>
    projectLock.run(payload.projectPath, () => normalizeExternalImages(projectService, payload))
  )

  const expertTools = new ExpertToolsService(historyService)
  ipcMain.handle('expert:history', async (_event, payload: IpcContractMap['expert:history']['request']) => expertTools.history(payload))
  ipcMain.handle('expert:createTag', async (_event, payload: IpcContractMap['expert:createTag']['request']) => expertTools.createTag(payload))
  ipcMain.handle('expert:resetPreview', async (_event, payload: IpcContractMap['expert:resetPreview']['request']) =>
    expertTools.resetPreview(payload)
  )
  ipcMain.handle('expert:reset', async (_event, payload: IpcContractMap['expert:reset']['request']) => {
    const response = await expertTools.reset(payload)
    await logger.log({
      level: 'warn',
      category: 'project',
      event: 'guided-reset',
      message: 'Project brought back to an earlier commit with a guided reset.',
      context: { projectPath: payload.projectPath, commit: payload.commitHash.slice(0, 7), restoredPaths: response.restoredPaths }
    })
    return response
  })
  ipcMain.handle('expert:logs', async (_event, payload: IpcContractMap['expert:logs']['request']) => ({
    logsDirectory: logger.getLogsDirectory(),
    entries: await logger.readRecentEntries(Math.min(Math.max(payload.limit ?? 200, 1), 1000))
  }))

  const savedSearches = new SavedSearchService()
  ipcMain.handle('search:listSaved', async (_event, payload: IpcContractMap['search:listSaved']['request']) => savedSearches.list(payload))
  ipcMain.handle('search:save', async (_event, payload: IpcContractMap['search:save']['request']) => savedSearches.save(payload))
  ipcMain.handle('search:deleteSaved', async (_event, payload: IpcContractMap['search:deleteSaved']['request']) =>
    savedSearches.delete(payload)
  )

  ipcMain.handle('project:inspectHealth', async (_event, payload: IpcContractMap['project:inspectHealth']['request']) =>
    inspectProjectHealth(payload.projectPath)
  )

  ipcMain.handle('project:recover', async (_event, payload: IpcContractMap['project:recover']['request']) => {
    const response = await recoverProject(projectService, payload)
    await appSettingsService.rememberProject(response.projectPath)
    await logger.log({
      level: 'warn',
      category: 'project',
      event: 'project-recovered',
      message: 'Damaged project rebuilt from its text files.',
      context: {
        sourcePath: payload.projectPath,
        projectPath: response.projectPath,
        recovered: String(response.recoveredFiles.length),
        skipped: String(response.skippedFiles.length)
      }
    })
    return response
  })
}
