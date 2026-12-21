import { dialog, ipcMain } from 'electron'

import { PLUGIN_PACK_FILE_EXTENSION } from '@pecie/pack-contract'
import type { InspectPluginPackResponse, IpcContractMap } from '@pecie/schemas'

import { AppSettingsService } from '../app/app-settings-service'
import { mainProcessText } from '../app/main-process-text'
import { AppLoggerService } from '../logging/app-logger-service'
import type { PluginPackService } from '../plugins/plugin-pack-service'
import type { PluginService } from '../plugins/plugin-service'

export function registerPluginPackHandlers(
  pluginPackService: PluginPackService,
  pluginService: PluginService,
  appSettingsService: AppSettingsService,
  logger: AppLoggerService
): void {
  const log = (event: string, message: string, context: Record<string, string | null>): Promise<unknown> =>
    logger.log({ level: context.issueCodes ? 'warn' : 'info', category: 'settings', event, message, context })

  ipcMain.handle(
    'pluginPacks:inspect',
    async (_event, payload: IpcContractMap['pluginPacks:inspect']['request']): Promise<InspectPluginPackResponse> => {
      let path = payload.path
      if (!path) {
        const picked = await dialog.showOpenDialog({
          properties: ['openFile'],
          filters: [
            {
              name: mainProcessText(await appSettingsService.getLocale()).pluginPackFilter,
              extensions: [PLUGIN_PACK_FILE_EXTENSION.slice(1)]
            }
          ]
        })
        path = picked.filePaths[0]
        if (picked.canceled || !path) return { status: 'canceled', issues: [] }
      }
      return pluginPackService.inspect(path)
    }
  )

  ipcMain.handle('pluginPacks:install', async (_event, payload: IpcContractMap['pluginPacks:install']['request']) => {
    const response = await pluginPackService.install(payload.path, payload.archiveHash)
    await log('plugin-pack-install', 'Plugin pack install attempted.', {
      status: response.status,
      issueCodes: response.issues.map((issue) => issue.code).join(',')
    })
    return response
  })

  ipcMain.handle('pluginPacks:remove', async (_event, payload: IpcContractMap['pluginPacks:remove']['request']) => {
    const response = await pluginService.removePlugin(payload.pluginId)
    await log('plugin-pack-remove', 'Plugin pack removed.', { pluginId: payload.pluginId })
    return response
  })

  ipcMain.handle(
    'pluginPacks:restorePrevious',
    async (_event, payload: IpcContractMap['pluginPacks:restorePrevious']['request']) => {
      const response = await pluginService.restorePreviousPlugin(payload.pluginId)
      await log('plugin-pack-restore', 'Previous version of a plugin pack restored.', { pluginId: payload.pluginId })
      return response
    }
  )
}
