import { app, BrowserWindow, shell } from 'electron'
import { access, cp, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

import { is } from '@electron-toolkit/utils'
import {
  AppSettingsService,
  AppLoggerService,
  AssistantAccessStore,
  CITATION_TURNS,
  CitationService,
  ExportService,
  GitAdapter,
  HISTORY_TURNS,
  HistoryService,
  PreviewService,
  PrivacyService,
  OrganizationPolicyReader,
  organizationPolicyFile,
  PluginPackService,
  PluginService,
  PROJECT_TURNS,
  ProjectFileSystem,
  ProjectLock,
  ProjectService,
  RESEARCH_TURNS,
  ResearchService,
  ShareService,
  PublisherKeyStore,
  TemplatePackService,
  ExportRuntimeResolver,
  registerAssistantHandlers,
  registerPluginPackHandlers,
  registerProjectHandlers,
  registerSettingsHandlers,
  registerShellHandlers,
  registerTemplatePackHandlers,
  followChanges,
  installAssistantServer,
  mainProcessText,
  ownAppImage,
  type AssistantServerOptions,
  type MainProcessText
} from '@pecie/infrastructure'
import type { DocumentChangedEvent, ProjectChangedEvent } from '@pecie/schemas'
import desktopPackage from '../../package.json'
import appIconPath from '../renderer/src/asset/Icon.png'
import splashLogoSvg from '../renderer/src/asset/Icon.svg?raw'
import { saveTextBeforeClose } from './close-guard'
import { readPackPreviewRequest, runPackPreview } from './pack-preview'

const shouldDisableElectronSandbox = process.env.ELECTRON_DISABLE_SANDBOX === '1'

if (process.platform === 'linux') {
  app.setName('pecie')
}

if (shouldDisableElectronSandbox) {
  app.commandLine.appendSwitch('no-sandbox')
  app.commandLine.appendSwitch('disable-setuid-sandbox')
}

function uniquePaths(paths: string[]): string[] {
  return Array.from(new Set(paths))
}

function getAppIconPath(): string {
  return join(__dirname, appIconPath.replace(/^[/\\]+/, ''))
}

function getSplashLogoMarkup(): string {
  if (typeof splashLogoSvg === 'string' && splashLogoSvg.trim()) {
    return `<div class="mark mark--svg" aria-hidden="true">${splashLogoSvg}</div>`
  }

  return '<div class="mark mark--fallback" aria-hidden="true">P</div>'
}

function createSplashWindow(text: MainProcessText, lang: string): BrowserWindow {
  const iconPath = getAppIconPath()
  const splashWindow = new BrowserWindow({
    width: 420,
    height: 320,
    frame: false,
    transparent: false,
    resizable: false,
    movable: false,
    show: true,
    center: true,
    alwaysOnTop: true,
    backgroundColor: '#161410',
    icon: iconPath
  })

  splashWindow.loadURL(
    `data:text/html;charset=UTF-8,${encodeURIComponent(`
      <!doctype html>
      <html lang="${lang}">
        <head>
          <meta charset="UTF-8" />
          <title>Pecie</title>
          <style>
            body {
              margin: 0;
              display: grid;
              place-items: center;
              min-height: 100vh;
              background: radial-gradient(circle at top, #7f5d2a, transparent 35%), #161410;
              color: #f8f2e7;
              font-family: ui-sans-serif, system-ui, sans-serif;
            }
            .splash {
              display: grid;
              gap: 18px;
              justify-items: center;
              text-align: center;
            }
            .mark {
              width: 92px;
              height: 92px;
              border-radius: 28px;
              border: 1px solid rgba(248, 242, 231, 0.16);
              background: rgba(248, 242, 231, 0.08);
              display: block;
              object-fit: contain;
              padding: 10px;
            }
            .mark--svg {
              padding: 12px;
            }
            .mark--svg svg {
              display: block;
              width: 100%;
              height: 100%;
              filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.95)) drop-shadow(0 0 10px rgba(255, 255, 255, 0.72));
            }
            .mark--fallback {
              display: grid;
              place-items: center;
              font-size: 42px;
              font-weight: 800;
            }
            .label {
              font-size: 28px;
              font-weight: 700;
              letter-spacing: -0.04em;
            }
            .hint {
              color: rgba(248, 242, 231, 0.7);
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <main class="splash" aria-label="${text.splashLabel}">
            ${getSplashLogoMarkup()}
            <div class="label">Pecie</div>
            <div class="hint">${text.splashHint}</div>
          </main>
        </body>
      </html>
    `)}`
  )

  return splashWindow
}

function createWindow(splashWindow: BrowserWindow | null): void {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 800,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#161410',
    icon: getAppIconPath(),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: !shouldDisableElectronSandbox,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  saveTextBeforeClose(mainWindow)

  // The first frame may never be drawn, for example behind a locked screen: a loaded page is enough.
  let revealed = false
  const reveal = (): void => {
    if (revealed) return
    revealed = true
    splashWindow?.close()
    mainWindow.show()
  }
  mainWindow.once('ready-to-show', reveal)
  mainWindow.webContents.once('did-finish-load', reveal)

  // The app window never leaves the app: a link inside a viewed document must not replace it.
  // External links reach the system browser through the window-open handler below.
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url !== mainWindow.webContents.getURL()) {
      event.preventDefault()
    }
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    let protocol = ''
    try {
      protocol = new URL(url).protocol
    } catch {
      protocol = ''
    }

    if (['https:', 'http:', 'mailto:'].includes(protocol)) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  if (is.dev && process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
    return
  }

  void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
}

async function pathExists(targetPath: string): Promise<boolean> {
  return access(targetPath)
    .then(() => true)
    .catch(() => false)
}

async function configureAppStorage(): Promise<string> {
  const legacyUserDataPath = app.getPath('userData')
  const previousHomeDirectory = join(app.getPath('home'), 'pecie')
  const appDataDirectory = join(app.getPath('home'), '.pecie')

  if (!(await pathExists(appDataDirectory)) && (await pathExists(previousHomeDirectory))) {
    await mkdir(appDataDirectory, { recursive: true })
    await cp(previousHomeDirectory, appDataDirectory, {
      recursive: true,
      force: false
    })
  } else if (!(await pathExists(appDataDirectory)) && (await pathExists(legacyUserDataPath))) {
    await mkdir(appDataDirectory, { recursive: true })
    await cp(legacyUserDataPath, appDataDirectory, {
      recursive: true,
      force: false
    })
  } else {
    await mkdir(appDataDirectory, { recursive: true })
  }

  app.setPath('userData', appDataDirectory)
  return appDataDirectory
}

function createExportService(projectFileSystem: ProjectFileSystem): ExportService {
  const exportRuntimeResolver = new ExportRuntimeResolver({
    resourceRoots: uniquePaths([
      join(app.getAppPath(), 'resources'),
      join(__dirname, '../../resources'),
      process.resourcesPath
    ])
  })
  return new ExportService(projectFileSystem, undefined, exportRuntimeResolver, [
    join(process.resourcesPath, 'fonts'),
    join(__dirname, '../../src/renderer/src/asset/fonts')
  ])
}

function sendToWindows(channel: 'document:changed', change: DocumentChangedEvent): void
function sendToWindows(channel: 'project:changed', change: ProjectChangedEvent): void
function sendToWindows(channel: string, change: unknown): void {
  for (const window of BrowserWindow.getAllWindows()) window.webContents.send(channel, change)
}

function assistantServerOptions(dataDirectory: string): AssistantServerOptions {
  return {
    source: join(__dirname, 'mcp/pecie-mcp.cjs'),
    dataDirectory,
    execPath: process.execPath,
    appImage: ownAppImage(process),
    testEnvironment: app.isPackaged
      ? undefined
      : {
          PECIE_RESOURCES_DIR: join(__dirname, '../../resources'),
          ...(process.env.PECIE_POLICY_FILE ? { PECIE_POLICY_FILE: process.env.PECIE_POLICY_FILE } : {})
        }
  }
}

async function startApp(): Promise<void> {
  app.setAppUserModelId('com.pecie.desktop')
  const appDataDirectory = await configureAppStorage()

  const logger = new AppLoggerService(appDataDirectory)
  const appSettingsService = new AppSettingsService(appDataDirectory, app.getPath('documents'), app.getLocale())
  const projectFileSystem = new ProjectFileSystem()
  const shareService = new ShareService(projectFileSystem)
  // An assistant's server writes in the same projects from another process.
  const projectLock = new ProjectLock(join(appDataDirectory, 'locks'))
  const citationService = projectLock.guard(new CitationService(projectFileSystem), CITATION_TURNS)
  const researchService = projectLock.guard(new ResearchService(projectFileSystem), RESEARCH_TURNS)
  const historyService = projectLock.guard(new HistoryService(projectFileSystem, new GitAdapter(), logger), HISTORY_TURNS)
  const projectService = projectLock.guard(
    new ProjectService(projectFileSystem, undefined, logger, historyService),
    PROJECT_TURNS
  )
  const privacyService = new PrivacyService(appDataDirectory, projectFileSystem, projectService, logger)
  // Packs are matched against the version in package.json: app.getVersion() is not it when Electron runs the sources.
  // Only an app run from its sources, as the tests do, reads its rules from somewhere else.
  const testPolicyFile = app.isPackaged ? undefined : process.env.PECIE_POLICY_FILE
  const policy = new OrganizationPolicyReader(
    testPolicyFile ?? organizationPolicyFile(process.platform, process.env),
    !testPolicyFile && process.platform !== 'win32'
  )
  const publisherKeys = new PublisherKeyStore(appDataDirectory, policy)
  const pluginPackService = new PluginPackService(appDataDirectory, desktopPackage.version, publisherKeys)
  const pluginService = new PluginService(appDataDirectory, {
    projectApi: {
      // Plugin writes go through the same save path as the editor, inside the project of the running hook.
      writeDocument: async ({ documentId, markdown }, { projectPath }) => {
        if (!projectPath) {
          throw new Error('This plugin hook has no project to write to.')
        }
        const { document } = await projectService.loadDocument({ projectPath, documentId })
        await projectService.saveDocument({
          projectPath,
          documentId,
          title: document.title,
          body: markdown,
          authorProfile: await appSettingsService.getAuthorProfile(),
          saveMode: 'autosave'
        })
        sendToWindows('document:changed', { projectPath, documentId, source: 'plugin', textChanged: markdown.trim() !== document.body.trim() })
      }
    }
  }, pluginPackService)
  registerSettingsHandlers(appSettingsService, privacyService, logger)
  registerPluginPackHandlers(pluginPackService, pluginService, appSettingsService, logger)
  const assistantAccess = new AssistantAccessStore(appDataDirectory)
  const assistantServer = assistantServerOptions(appDataDirectory)
  const templatePackService = new TemplatePackService(appDataDirectory, desktopPackage.version, publisherKeys)
  registerTemplatePackHandlers(
    templatePackService,
    publisherKeys,
    appSettingsService,
    logger
  )
  registerProjectHandlers(
    projectService,
    citationService,
    researchService,
    shareService,
    historyService,
    appSettingsService,
    pluginService,
    templatePackService,
    projectLock,
    assistantAccess,
    logger
  )
  registerAssistantHandlers(assistantAccess, assistantServer, policy, appSettingsService, logger)
  registerShellHandlers(
    createExportService(projectFileSystem),
    new PreviewService(projectFileSystem),
    appSettingsService,
    pluginService,
    logger,
    appDataDirectory
  )

  followChanges(appDataDirectory, (change) => {
    for (const documentId of change.documentIds) {
      sendToWindows('document:changed', { projectPath: change.projectPath, documentId, source: 'assistant', textChanged: change.textChanged })
    }
    sendToWindows('project:changed', change)
  })
  // Assistants keep the path they were given: after an update, this version's server takes its place there.
  await installAssistantServer(assistantServer).catch((error: unknown) =>
    logger.log({
      level: 'warn',
      category: 'settings',
      event: 'assistant-server-install',
      message: 'The server for AI assistants could not be put in place.',
      context: { error: error instanceof Error ? error.message : String(error) }
    })
  )

  const locale = await appSettingsService.getLocale()
  const splashWindow = createSplashWindow(mainProcessText(locale), locale.slice(0, 2))
  createWindow(splashWindow)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow(null)
    }
  })
}

const packPreview = readPackPreviewRequest(process.argv)
if (packPreview) {
  void runPackPreview(packPreview, createExportService(new ProjectFileSystem()), desktopPackage.version)
} else {
  void app.whenReady().then(startApp)
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
