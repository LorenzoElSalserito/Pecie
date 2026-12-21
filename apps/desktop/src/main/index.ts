import { app, BrowserWindow, shell } from 'electron'
import { access, cp, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

import { is } from '@electron-toolkit/utils'
import {
  AppSettingsService,
  AppLoggerService,
  CitationService,
  ExportService,
  GitAdapter,
  HistoryService,
  PreviewService,
  PrivacyService,
  OrganizationPolicyReader,
  organizationPolicyFile,
  PluginPackService,
  PluginService,
  ProjectFileSystem,
  ProjectService,
  ResearchService,
  ShareService,
  PublisherKeyStore,
  TemplatePackService,
  ExportRuntimeResolver,
  registerPluginPackHandlers,
  registerProjectHandlers,
  registerSettingsHandlers,
  registerShellHandlers,
  registerTemplatePackHandlers,
  mainProcessText,
  type MainProcessText
} from '@pecie/infrastructure'
import type { DocumentChangedEvent } from '@pecie/schemas'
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

  mainWindow.on('ready-to-show', () => {
    splashWindow?.close()
    mainWindow.show()
  })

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

async function startApp(): Promise<void> {
  app.setAppUserModelId('com.pecie.desktop')
  const appDataDirectory = await configureAppStorage()

  const logger = new AppLoggerService(appDataDirectory)
  const appSettingsService = new AppSettingsService(appDataDirectory, app.getPath('documents'), app.getLocale())
  const projectFileSystem = new ProjectFileSystem()
  const citationService = new CitationService(projectFileSystem)
  const researchService = new ResearchService(projectFileSystem)
  const shareService = new ShareService(projectFileSystem)
  const historyService = new HistoryService(projectFileSystem, new GitAdapter(), logger)
  const projectService = new ProjectService(projectFileSystem, undefined, logger, historyService)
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
        const change: DocumentChangedEvent = { projectPath, documentId }
        for (const window of BrowserWindow.getAllWindows()) {
          window.webContents.send('document:changed', change)
        }
      }
    }
  }, pluginPackService)
  registerSettingsHandlers(appSettingsService, privacyService, logger)
  registerPluginPackHandlers(pluginPackService, pluginService, appSettingsService, logger)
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
    logger
  )
  registerShellHandlers(
    createExportService(projectFileSystem),
    new PreviewService(projectFileSystem),
    appSettingsService,
    pluginService,
    logger,
    appDataDirectory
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
