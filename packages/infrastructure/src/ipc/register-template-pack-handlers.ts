import { dialog, ipcMain } from 'electron'

import { PACK_FILE_EXTENSION } from '@pecie/pack-contract'
import type { IpcContractMap } from '@pecie/schemas'

import { AppSettingsService } from '../app/app-settings-service'
import { mainProcessText } from '../app/main-process-text'
import { AppLoggerService } from '../logging/app-logger-service'
import { PublisherKeyStore } from '../template-packs/publisher-key-store'
import { TemplatePackService } from '../template-packs/template-pack-service'

export function registerTemplatePackHandlers(
  templatePackService: TemplatePackService,
  publisherKeys: PublisherKeyStore,
  appSettingsService: AppSettingsService,
  logger: AppLoggerService
): void {
  ipcMain.handle('templatePacks:list', async () => templatePackService.listPacks())

  ipcMain.handle(
    'templatePacks:install',
    async (_event, payload: IpcContractMap['templatePacks:install']['request']) => {
      let path = payload.path
      if (!path) {
        const picked = await dialog.showOpenDialog({
          properties: ['openFile'],
          filters: [
            {
              name: mainProcessText(await appSettingsService.getLocale()).templatePackFilter,
              extensions: [PACK_FILE_EXTENSION.slice(1)]
            }
          ]
        })
        if (picked.canceled || !picked.filePaths[0]) {
          return { status: 'canceled', issues: [], ...(await templatePackService.listPacks()) }
        }
        path = picked.filePaths[0]
      }
      const response = await templatePackService.installPack(path)
      await logger.log({
        level: response.issues.length > 0 ? 'warn' : 'info',
        category: 'settings',
        event: 'template-pack-install',
        message: 'Template pack install attempted.',
        context: {
          status: response.status,
          packId: response.pack?.id ?? null,
          version: response.pack?.version ?? null,
          issueCodes: response.issues.map((issue) => issue.code).join(',')
        }
      })
      return response
    }
  )

  ipcMain.handle('policy:get', async () => publisherKeys.policy.summary())

  ipcMain.handle('publisherKeys:list', async () => publisherKeys.list())

  ipcMain.handle(
    'publisherKeys:read',
    async (
      _event,
      payload: IpcContractMap['publisherKeys:read']['request']
    ): Promise<IpcContractMap['publisherKeys:read']['response']> => {
      let path = payload.path
      if (!path) {
        const picked = await dialog.showOpenDialog({
          properties: ['openFile'],
          filters: [
            {
              name: mainProcessText(await appSettingsService.getLocale()).publisherKeyFilter,
              extensions: ['json']
            }
          ]
        })
        if (picked.canceled || !picked.filePaths[0]) return { status: 'canceled' }
        path = picked.filePaths[0]
      }
      return publisherKeys.readKeyFile(path)
    }
  )

  ipcMain.handle(
    'publisherKeys:add',
    async (_event, payload: IpcContractMap['publisherKeys:add']['request']) => {
      const response = await publisherKeys.add(payload.name, payload.publicKey)
      await logger.log({
        level: 'info',
        category: 'settings',
        event: 'publisher-key-add',
        message: 'Publisher key trusted.',
        context: { keyCount: response.keys.length }
      })
      return response
    }
  )

  ipcMain.handle(
    'publisherKeys:remove',
    async (_event, payload: IpcContractMap['publisherKeys:remove']['request']) => {
      const response = await publisherKeys.remove(payload.keyId)
      await logger.log({
        level: 'info',
        category: 'settings',
        event: 'publisher-key-remove',
        message: 'Publisher key no longer trusted.',
        context: { keyId: payload.keyId }
      })
      return response
    }
  )

  ipcMain.handle(
    'templatePacks:remove',
    async (_event, payload: IpcContractMap['templatePacks:remove']['request']) => {
      const response = await templatePackService.removePack(payload.id)
      await logger.log({
        level: 'info',
        category: 'settings',
        event: 'template-pack-remove',
        message: 'Template pack removed.',
        context: { packId: payload.id }
      })
      return response
    }
  )

  ipcMain.handle(
    'templatePacks:restorePrevious',
    async (_event, payload: IpcContractMap['templatePacks:restorePrevious']['request']) => {
      const response = await templatePackService.restorePreviousPack(payload.id)
      await logger.log({
        level: 'info',
        category: 'settings',
        event: 'template-pack-restore-previous',
        message: 'Previous template pack version restored.',
        context: { packId: payload.id }
      })
      return response
    }
  )

  ipcMain.handle(
    'templatePacks:listTextStyles',
    async (_event, payload: IpcContractMap['templatePacks:listTextStyles']['request']) =>
      templatePackService.listProjectTextStyles(payload.projectPath)
  )

  ipcMain.handle(
    'templatePacks:addToProject',
    async (_event, payload: IpcContractMap['templatePacks:addToProject']['request']) => {
      const response = await templatePackService.addToProject(payload.id, payload.projectPath)
      await logger.log({
        level: response.issues.length > 0 ? 'warn' : 'info',
        category: 'settings',
        event: 'template-pack-add-to-project',
        message: 'Template pack added to a project.',
        context: {
          packId: payload.id,
          status: response.status,
          profileCount: response.added.length,
          textStyleCount: response.addedStyles.length,
          issueCodes: response.issues.map((issue) => issue.code).join(',')
        }
      })
      return response
    }
  )
}
