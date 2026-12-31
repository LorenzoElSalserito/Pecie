import path from 'node:path'

import { ipcMain } from 'electron'

import type { AssistantProject, IpcContractMap, ListAssistantProjectsResponse } from '@pecie/schemas'

import { AppSettingsService } from '../app/app-settings-service'
import { AppLoggerService } from '../logging/app-logger-service'
import { AssistantAccessStore } from '../mcp/access'
import { assistantLaunch, type AssistantServerOptions } from '../mcp/launch'
import { areAssistantsAllowed, OrganizationPolicyReader } from '../policy/organization-policy'

export function registerAssistantHandlers(
  assistantAccess: AssistantAccessStore,
  serverOptions: AssistantServerOptions,
  policy: OrganizationPolicyReader,
  appSettingsService: AppSettingsService,
  logger: AppLoggerService
): void {
  const list = async (): Promise<ListAssistantProjectsResponse> => {
    const [rules, shared, recent] = await Promise.all([
      policy.read(),
      assistantAccess.list(),
      appSettingsService.listRecentProjects()
    ])
    const available = recent.filter((project) => project.available).map((project) => project.projectPath)
    const titles = new Map(recent.map(({ projectPath, title }) => [projectPath, title]))
    const access = new Map(shared.map((project) => [project.projectPath, project.access]))
    const describe = (projectPath: string): AssistantProject => ({
      projectPath,
      title: titles.get(projectPath) ?? path.basename(projectPath, '.pe'),
      access: access.get(projectPath) ?? 'off'
    })
    return {
      allowed: areAssistantsAllowed(rules),
      projects: [...new Set([...available, ...access.keys()])].map(describe)
    }
  }

  ipcMain.handle('assistants:list', list)

  ipcMain.handle('assistants:setAccess', async (_event, payload: IpcContractMap['assistants:setAccess']['request']) => {
    await assistantAccess.set(payload.projectPath, payload.access)
    await logger.log({
      level: 'info',
      category: 'settings',
      event: 'assistant-access',
      message: 'Access of AI assistants to a project changed.',
      context: { projectPath: payload.projectPath, access: payload.access }
    })
    return list()
  })

  ipcMain.handle('assistants:launch', async (_event, payload: IpcContractMap['assistants:launch']['request']) =>
    assistantLaunch(serverOptions, payload.projectPath)
  )
}
