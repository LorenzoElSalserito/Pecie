import { randomUUID } from 'node:crypto'
import { access, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type {
  AppBootstrapResponse,
  AppSettings,
  AuthorProfile,
  BinderDocument,
  BinderNode,
  GetPreviewModeResponse,
  PreviewMode,
  SetPreviewModeRequest,
  SetPreviewModeResponse,
  SaveAppSettingsRequest,
  SaveAppSettingsResponse,
  SupportedLocale
} from '@pecie/schemas'
import { normalizeFontPreference, validateBinderDocument } from '@pecie/schemas'

import { ProjectFileSystem } from '../fs/project-file-system'
import { MonthlySupportService } from './monthly-support-service'

const SETTINGS_FILENAME = 'app-settings.json'
const THEMES = ['light', 'dark', 'system'] as const
const UI_ZOOMS = [10, 25, 50, 75, 100, 125, 150] as const
const AUTHOR_ROLES = ['student', 'researcher', 'writer', 'editor', 'author'] as const
const LOCALES = ['it-IT', 'en-US', 'de-DE', 'es-ES', 'fr-FR', 'nl-NL', 'pl-PL', 'pt-PT'] as const
const PREVIEW_MODES = ['ultra-performance', 'performance', 'full'] as const

function oneOf<const T>(allowed: readonly T[], value: unknown, fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

function stringList(value: unknown, options: { nonBlank?: boolean } = {}): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string' && (!options.nonBlank || item.trim().length > 0))
}

function openedAtEntries(value: unknown, recentPaths: string[]): Record<string, string> {
  if (!value || typeof value !== 'object') return {}
  const entries = Object.entries(value as Record<string, unknown>).filter(
    (entry): entry is [string, string] => recentPaths.includes(entry[0]) && typeof entry[1] === 'string' && !Number.isNaN(Date.parse(entry[1]))
  )
  return Object.fromEntries(entries)
}

function without(list: string[] | undefined, item: string): string[] {
  return (list ?? []).filter((entry) => entry !== item)
}

type PreviewSettings = AppSettings['preview']

/** Keeps the page-marker entries that name both a project and a profile. */
function normalizePageMarkerEntries(entries: unknown): PreviewSettings['pageMarkers']['byProjectAndProfile'] {
  if (!entries || typeof entries !== 'object') return {}
  return Object.fromEntries(
    Object.entries(entries as PreviewSettings['pageMarkers']['byProjectAndProfile']).flatMap(([key, value]) => {
      if (!value || typeof value !== 'object') return []
      const projectId = typeof value.projectId === 'string' ? value.projectId.trim() : ''
      const profileId = typeof value.profileId === 'string' ? value.profileId.trim() : ''
      if (!projectId || !profileId) return []
      return [[key, { projectId, profileId, showPageMarkers: value.showPageMarkers !== false }]]
    })
  )
}

/** Keeps the export-preview entries that name a profile. */
function normalizeExportPreviewEntries(entries: unknown): PreviewSettings['exportPreview']['byProfile'] {
  if (!entries || typeof entries !== 'object') return {}
  return Object.fromEntries(
    Object.entries(entries as PreviewSettings['exportPreview']['byProfile']).flatMap(([key, value]) => {
      if (!value || typeof value !== 'object') return []
      const profileId = typeof value.profileId === 'string' ? value.profileId.trim() : ''
      if (!profileId) return []
      const lastDisclosureShownForMode = oneOf(PREVIEW_MODES, value.lastDisclosureShownForMode, null)
      return [[key, { profileId, showPreviewBeforeSave: value.showPreviewBeforeSave === true, lastDisclosureShownForMode }]]
    })
  )
}

export class AppSettingsService {
  private readonly fileSystem = new ProjectFileSystem()
  private readonly monthlySupport: MonthlySupportService

  public constructor(
    private readonly userDataDirectory: string,
    private readonly documentsDirectory: string,
    private readonly systemLocale: string
  ) {
    this.monthlySupport = new MonthlySupportService(userDataDirectory)
  }

  public async bootstrap(): Promise<AppBootstrapResponse> {
    // A support-state I/O failure must never prevent access to the writing workspace.
    await this.monthlySupport.initialize().catch((error: unknown) => console.warn('Monthly support unavailable.', error))
    const settingsPath = this.getSettingsPath()
    const fileExists = await access(settingsPath)
      .then(() => true)
      .catch(() => false)

    const defaults = {
      documentsDirectory: this.documentsDirectory,
      defaultWorkspaceDirectory: path.join(this.documentsDirectory, 'Pecie'),
      appDataDirectory: this.userDataDirectory
    }

    const savedSettings = fileExists ? ((await this.readSettings()) ?? undefined) : undefined
    const settings = this.normalizeSettings(savedSettings)

    await mkdir(settings.workspaceDirectory, { recursive: true })
    await this.persist(settings)

    return {
      settings,
      defaults,
      firstRun: !fileExists || !settings.authorProfile.name.trim(),
      quickResume: await this.loadQuickResume(settings.recentProjectPaths[0]),
      recentProjects: await this.describeRecentProjects(settings)
    }
  }

  public async saveSettings(input: SaveAppSettingsRequest): Promise<SaveAppSettingsResponse> {
    const settings = this.normalizeSettings(input.settings)
    await mkdir(settings.workspaceDirectory, { recursive: true })
    await this.persist(settings)
    return { settings }
  }

  public async listRecentProjects(): Promise<AppBootstrapResponse['recentProjects']> {
    return this.describeRecentProjects(this.normalizeSettings((await this.readSettings()) ?? undefined))
  }

  public async claimMonthlySupport(): Promise<{ show: boolean }> {
    const settings = await this.readSettings()
    if (!settings?.authorProfile?.name?.trim()) return { show: false }
    return this.monthlySupport.claim()
  }

  public async getPreviewMode(): Promise<GetPreviewModeResponse> {
    const settings = this.normalizeSettings((await this.readSettings()) ?? undefined)
    return {
      mode: settings.preview.mode,
      disclosuresSeen: settings.preview.disclosuresSeen
    }
  }

  public async setPreviewMode(input: SetPreviewModeRequest): Promise<SetPreviewModeResponse> {
    const current = this.normalizeSettings((await this.readSettings()) ?? undefined)
    const mode = this.normalizePreviewMode(input.mode)
    const settings: AppSettings = {
      ...current,
      preview: {
        ...current.preview,
        mode,
        disclosuresSeen: input.markDisclosureSeen
          ? {
              ...current.preview.disclosuresSeen,
              [mode]: true
            }
          : current.preview.disclosuresSeen
      }
    }
    await this.persist(settings)
    return {
      mode,
      settings
    }
  }

  /** Interface language, read without the side effects of `bootstrap`. */
  public async getLocale(): Promise<SupportedLocale> {
    return this.normalizeSettings((await this.readSettings()) ?? undefined).locale
  }

  /** Current author profile, read without the side effects of `bootstrap`. */
  public async getAuthorProfile(): Promise<AppSettings['authorProfile']> {
    return this.normalizeSettings((await this.readSettings()) ?? undefined).authorProfile
  }

  public async rememberProject(projectPath: string): Promise<void> {
    await this.updateSettings((current) => ({
      workspaceDirectory: path.dirname(projectPath),
      recentProjectPaths: [projectPath, ...without(current.recentProjectPaths, projectPath)],
      recentProjectOpenedAt: { ...current.recentProjectOpenedAt, [projectPath]: new Date().toISOString() },
      archivedProjectPaths: without(current.archivedProjectPaths, projectPath)
    }))
  }

  public async archiveProject(projectPath: string, archivedPath: string): Promise<void> {
    await this.updateSettings((current) => ({
      recentProjectPaths: without(current.recentProjectPaths, projectPath),
      archivedProjectPaths: [archivedPath, ...without(current.archivedProjectPaths, archivedPath)]
    }))
  }

  public async restoreProject(projectPath: string, restoredPath: string): Promise<void> {
    await this.updateSettings((current) => ({
      archivedProjectPaths: without(current.archivedProjectPaths, projectPath),
      recentProjectPaths: [restoredPath, ...without(current.recentProjectPaths, restoredPath)]
    }))
  }

  public async removeProject(projectPath: string): Promise<void> {
    await this.updateSettings((current) => ({
      recentProjectPaths: without(current.recentProjectPaths, projectPath),
      archivedProjectPaths: without(current.archivedProjectPaths, projectPath)
    }))
  }

  /** Reads the stored settings, applies `change` and persists the normalized result. */
  private async updateSettings(change: (current: Partial<AppSettings>) => Partial<AppSettings>): Promise<void> {
    const current = (await this.readSettings()) ?? this.normalizeSettings()
    await this.persist(this.normalizeSettings({ ...current, ...change(current) }))
  }

  private async readSettings(): Promise<Partial<AppSettings> | null> {
    try {
      const raw = await readFile(this.getSettingsPath(), 'utf8')
      return JSON.parse(raw) as Partial<AppSettings>
    } catch {
      return null
    }
  }

  private normalizeSettings(candidate?: Partial<AppSettings>): AppSettings {
    // A first start follows the system language when Pecie speaks it.
    const locale = this.normalizeLocale(candidate?.locale ?? candidate?.authorProfile?.preferredLanguage ?? this.systemLocale)
    const authorProfile = this.normalizeAuthorProfile(candidate?.authorProfile, locale)

    return {
      workspaceDirectory: candidate?.workspaceDirectory?.trim() || path.join(this.documentsDirectory, 'Pecie'),
      locale,
      theme: oneOf(THEMES, candidate?.theme, 'system'),
      fontPreference: normalizeFontPreference(candidate?.fontPreference),
      uiZoom: oneOf(UI_ZOOMS, candidate?.uiZoom, 100),
      expertModeEnabled: candidate?.expertModeEnabled === true,
      recentProjectPaths: stringList(candidate?.recentProjectPaths),
      recentProjectOpenedAt: openedAtEntries(candidate?.recentProjectOpenedAt, stringList(candidate?.recentProjectPaths)),
      archivedProjectPaths: stringList(candidate?.archivedProjectPaths),
      authorProfile: {
        ...authorProfile,
        preferredLanguage: locale
      },
      preview: {
        mode: this.normalizePreviewMode(candidate?.preview?.mode),
        disclosuresSeen:
          candidate?.preview?.disclosuresSeen && typeof candidate.preview.disclosuresSeen === 'object'
            ? {
                'ultra-performance': Boolean(candidate.preview.disclosuresSeen['ultra-performance']),
                performance: Boolean(candidate.preview.disclosuresSeen.performance),
                full: Boolean(candidate.preview.disclosuresSeen.full)
              }
            : {},
        pageMarkers: {
          byProjectAndProfile: normalizePageMarkerEntries(candidate?.preview?.pageMarkers?.byProjectAndProfile)
        },
        exportPreview: {
          byProfile: normalizeExportPreviewEntries(candidate?.preview?.exportPreview?.byProfile),
          globalDefault: false
        }
      },
      tutorialProgress: {
        completedTutorialIds: stringList(candidate?.tutorialProgress?.completedTutorialIds, { nonBlank: true }),
        skippedTutorialIds: stringList(candidate?.tutorialProgress?.skippedTutorialIds, { nonBlank: true }),
        lastTutorialId:
          typeof candidate?.tutorialProgress?.lastTutorialId === 'string' && candidate.tutorialProgress.lastTutorialId.trim().length > 0
            ? candidate.tutorialProgress.lastTutorialId.trim()
            : undefined,
        activeSession:
          candidate?.tutorialProgress?.activeSession &&
          typeof candidate.tutorialProgress.activeSession === 'object' &&
          typeof candidate.tutorialProgress.activeSession.tutorialId === 'string' &&
          candidate.tutorialProgress.activeSession.tutorialId.trim().length > 0 &&
          Number.isInteger(candidate.tutorialProgress.activeSession.stepIndex) &&
          candidate.tutorialProgress.activeSession.stepIndex >= 0 &&
          (candidate.tutorialProgress.activeSession.status === 'running' ||
            candidate.tutorialProgress.activeSession.status === 'paused')
            ? {
                tutorialId: candidate.tutorialProgress.activeSession.tutorialId.trim(),
                stepIndex: candidate.tutorialProgress.activeSession.stepIndex,
                status: candidate.tutorialProgress.activeSession.status
              }
            : undefined
      },
      onboardingCompleted: Boolean(candidate?.onboardingCompleted)
    }
  }

  private normalizeAuthorProfile(candidate: Partial<AuthorProfile> | undefined, locale: SupportedLocale): AuthorProfile {
    return {
      name: candidate?.name?.trim() || '',
      role: oneOf(AUTHOR_ROLES, candidate?.role, 'student'),
      institutionName: candidate?.institutionName?.trim() || undefined,
      department: candidate?.department?.trim() || undefined,
      preferredLanguage: this.normalizeLocale(candidate?.preferredLanguage ?? locale)
    }
  }

  private normalizeLocale(locale: string): SupportedLocale {
    const normalizedLocale = locale.toLowerCase()
    return LOCALES.find((supported) => normalizedLocale.startsWith(supported.slice(0, 2).toLowerCase())) ?? 'en-US'
  }

  private normalizePreviewMode(mode: string | undefined): PreviewMode {
    return oneOf(PREVIEW_MODES, mode, 'performance')
  }

  private async persist(settings: AppSettings): Promise<void> {
    await mkdir(this.userDataDirectory, { recursive: true })
    // Write then rename: a crash mid-write (settings are saved after every document save) must
    // never leave a truncated file that would reset the user's preferences and recent projects.
    // The temporary name is unique because saves from different IPC calls can overlap.
    const settingsPath = this.getSettingsPath()
    const temporaryPath = `${settingsPath}.${process.pid}.${randomUUID()}.tmp`
    try {
      await writeFile(temporaryPath, JSON.stringify(settings, null, 2), 'utf8')
      await rename(temporaryPath, settingsPath)
    } catch (error) {
      await rm(temporaryPath, { force: true })
      throw error
    }
  }

  /** Title and availability of each recent project, so the launcher can flag the ones that moved or vanished. */
  private async describeRecentProjects(settings: AppSettings): Promise<AppBootstrapResponse['recentProjects']> {
    return Promise.all(
      settings.recentProjectPaths.map(async (projectPath) => {
        const lastOpenedAt = settings.recentProjectOpenedAt?.[projectPath]
        const available = projectPath.endsWith('.pe') && (await stat(projectPath).then((entry) => entry.isDirectory(), () => false))
        if (!available) return { projectPath, available, lastOpenedAt }
        // A damaged project stays openable (opening it offers recovery); it only loses its title here.
        const manifest = await this.fileSystem.readJson<{ title?: unknown }>(projectPath, 'manifest.json').catch(() => null)
        const title = typeof manifest?.title === 'string' && manifest.title.trim() ? manifest.title.trim() : undefined
        return { projectPath, available, title, lastOpenedAt }
      })
    )
  }

  private async loadQuickResume(projectPath?: string): Promise<AppBootstrapResponse['quickResume']> {
    if (!projectPath) {
      return undefined
    }

    try {
      this.fileSystem.assertProjectPath(projectPath)
      const binder = validateBinderDocument(await this.fileSystem.readJson<BinderDocument>(projectPath, 'binder.json'))
      const latestDocument = await this.findLatestEditedDocument(projectPath, binder.nodes)

      if (!latestDocument) {
        return undefined
      }

      const rawDocument = await this.fileSystem.readText(projectPath, latestDocument.path)
      const snippet = this.createSnippet(rawDocument)
      if (!snippet) {
        return undefined
      }

      return {
        projectPath,
        lastEditedSnippet: snippet,
        lastEditedAt: latestDocument.lastEditedAt
      }
    } catch {
      return undefined
    }
  }

  private async findLatestEditedDocument(
    projectPath: string,
    nodes: BinderNode[]
  ): Promise<{ path: string; lastEditedAt: string } | null> {
    const documents = await Promise.all(
      nodes
        .filter((node): node is BinderNode & { path: string } => node.type === 'document' && typeof node.path === 'string')
        .map(async (node) => {
          try {
            const stats = await this.fileSystem.statEntry(projectPath, node.path)
            return {
              path: node.path,
              lastEditedAt: stats.mtime.toISOString(),
              timestamp: stats.mtime.getTime()
            }
          } catch {
            return null
          }
        })
    )

    const latestDocument = documents
      .filter((document): document is { path: string; lastEditedAt: string; timestamp: number } => document !== null)
      .sort((left, right) => right.timestamp - left.timestamp)[0]

    return latestDocument
      ? {
          path: latestDocument.path,
          lastEditedAt: latestDocument.lastEditedAt
        }
      : null
  }

  private createSnippet(rawDocument: string): string {
    const body = rawDocument
      .replace(/^---\s*\n[\s\S]*?\n---\s*/u, '')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/`{1,3}[^`]*`{1,3}/g, ' ')
      .replace(/!\[[^\]]*]\([^)]+\)/g, ' ')
      .replace(/\[[^\]]*]\([^)]+\)/g, ' ')
      .replace(/[#>*_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    return body.slice(0, 80).trim()
  }

  private getSettingsPath(): string {
    return path.join(this.userDataDirectory, SETTINGS_FILENAME)
  }
}
