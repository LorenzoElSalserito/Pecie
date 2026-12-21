import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { AppSettingsService } from './app-settings-service'

describe('AppSettingsService', () => {
  const cleanupPaths: string[] = []

  afterEach(async () => {
    await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { recursive: true, force: true })))
  })

  it('normalizes and persists export preview preferences per profile', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-app-settings-'))
    cleanupPaths.push(root)
    const userDataDirectory = path.join(root, 'user-data')
    const documentsDirectory = path.join(root, 'documents')
    const service = new AppSettingsService(userDataDirectory, documentsDirectory, 'it-IT')

    const bootstrap = await service.bootstrap()
    const response = await service.saveSettings({
      settings: {
        ...bootstrap.settings,
        preview: {
          ...bootstrap.settings.preview,
          exportPreview: {
            byProfile: {
              'thesis-pdf': {
                profileId: 'thesis-pdf',
                showPreviewBeforeSave: true,
                lastDisclosureShownForMode: 'performance'
              },
              broken: {
                profileId: '   ',
                showPreviewBeforeSave: true,
                lastDisclosureShownForMode: 'invalid-mode' as never
              }
            },
            globalDefault: false
          }
        }
      }
    })

    expect(response.settings.preview.exportPreview.byProfile['thesis-pdf']).toEqual({
      profileId: 'thesis-pdf',
      showPreviewBeforeSave: true,
      lastDisclosureShownForMode: 'performance'
    })
    expect(response.settings.preview.exportPreview.byProfile.broken).toBeUndefined()
    expect(response.settings.preview.exportPreview.globalDefault).toBe(false)

    const raw = JSON.parse(await readFile(path.join(userDataDirectory, 'app-settings.json'), 'utf8')) as {
      preview?: { exportPreview?: { byProfile?: Record<string, unknown> } }
    }
    expect(raw.preview?.exportPreview?.byProfile?.['thesis-pdf']).toBeDefined()
  })

  it('normalizes and persists tutorial progress in app settings', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-app-settings-tutorials-'))
    cleanupPaths.push(root)
    const userDataDirectory = path.join(root, 'user-data')
    const documentsDirectory = path.join(root, 'documents')
    const service = new AppSettingsService(userDataDirectory, documentsDirectory, 'en-US')

    const bootstrap = await service.bootstrap()
    const response = await service.saveSettings({
      settings: {
        ...bootstrap.settings,
        tutorialProgress: {
          completedTutorialIds: ['workspace-basics', '', 12 as never],
          skippedTutorialIds: ['history-basics'],
          lastTutorialId: ' workspace-basics ',
          activeSession: {
            tutorialId: ' workspace-basics ',
            stepIndex: 2,
            status: 'running'
          }
        }
      }
    })

    expect(response.settings.tutorialProgress.completedTutorialIds).toEqual(['workspace-basics'])
    expect(response.settings.tutorialProgress.skippedTutorialIds).toEqual(['history-basics'])
    expect(response.settings.tutorialProgress.lastTutorialId).toBe('workspace-basics')
    expect(response.settings.tutorialProgress.activeSession).toEqual({
      tutorialId: 'workspace-basics',
      stepIndex: 2,
      status: 'running'
    })

    const raw = JSON.parse(await readFile(path.join(userDataDirectory, 'app-settings.json'), 'utf8')) as {
      tutorialProgress?: {
        completedTutorialIds?: string[]
        skippedTutorialIds?: string[]
        lastTutorialId?: string
        activeSession?: { tutorialId?: string; stepIndex?: number; status?: string }
      }
    }
    expect(raw.tutorialProgress?.completedTutorialIds).toEqual(['workspace-basics'])
    expect(raw.tutorialProgress?.skippedTutorialIds).toEqual(['history-basics'])
    expect(raw.tutorialProgress?.lastTutorialId).toBe('workspace-basics')
    expect(raw.tutorialProgress?.activeSession).toEqual({
      tutorialId: 'workspace-basics',
      stepIndex: 2,
      status: 'running'
    })
  })

  it('describes recent projects with title and last opening, and flags the ones that vanished', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-app-settings-'))
    cleanupPaths.push(root)
    const service = new AppSettingsService(path.join(root, 'user-data'), path.join(root, 'documents'), 'en-US')
    const present = path.join(root, 'workspace', 'novel.pe')
    const missing = path.join(root, 'workspace', 'gone.pe')
    await mkdir(present, { recursive: true })
    await writeFile(path.join(present, 'manifest.json'), JSON.stringify({ title: 'The Novel' }), 'utf8')

    await service.rememberProject(missing)
    await service.rememberProject(present)
    const bootstrap = await service.bootstrap()

    expect(bootstrap.settings.recentProjectPaths).toEqual([present, missing])
    expect(bootstrap.recentProjects).toEqual([
      { projectPath: present, available: true, title: 'The Novel', lastOpenedAt: expect.any(String) },
      { projectPath: missing, available: false, lastOpenedAt: expect.any(String) }
    ])
    expect(Number.isNaN(Date.parse(bootstrap.recentProjects[0].lastOpenedAt ?? ''))).toBe(false)

    // A damaged project keeps its place and stays openable, without a title.
    await rm(path.join(present, 'manifest.json'))
    expect((await service.bootstrap()).recentProjects[0]).toEqual({ projectPath: present, available: true, title: undefined, lastOpenedAt: expect.any(String) })

    // Forgetting a project from the list also drops its opening time.
    const saved = await service.saveSettings({ settings: { ...bootstrap.settings, recentProjectPaths: [present] } })
    expect(Object.keys(saved.settings.recentProjectOpenedAt ?? {})).toEqual([present])
  })

  it('defaults expert mode to false and persists explicit opt-in', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-app-settings-expert-mode-'))
    cleanupPaths.push(root)
    const userDataDirectory = path.join(root, 'user-data')
    const documentsDirectory = path.join(root, 'documents')
    const service = new AppSettingsService(userDataDirectory, documentsDirectory, 'en-US')

    const bootstrap = await service.bootstrap()
    expect(bootstrap.settings.expertModeEnabled).toBe(false)

    const response = await service.saveSettings({
      settings: {
        ...bootstrap.settings,
        expertModeEnabled: true
      }
    })

    expect(response.settings.expertModeEnabled).toBe(true)

    const raw = JSON.parse(await readFile(path.join(userDataDirectory, 'app-settings.json'), 'utf8')) as {
      expertModeEnabled?: boolean
    }
    expect(raw.expertModeEnabled).toBe(true)
  })

  it('accepts compact UI zoom values and falls back for unsupported values', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-app-settings-ui-zoom-'))
    cleanupPaths.push(root)
    const userDataDirectory = path.join(root, 'user-data')
    const documentsDirectory = path.join(root, 'documents')
    const service = new AppSettingsService(userDataDirectory, documentsDirectory, 'en-US')

    const bootstrap = await service.bootstrap()
    for (const uiZoom of [10, 25, 50] as const) {
      const response = await service.saveSettings({
        settings: {
          ...bootstrap.settings,
          uiZoom
        }
      })

      expect(response.settings.uiZoom).toBe(uiZoom)
    }

    const fallbackResponse = await service.saveSettings({
      settings: {
        ...bootstrap.settings,
        uiZoom: 5 as never
      }
    })

    expect(fallbackResponse.settings.uiZoom).toBe(100)
  })

  it('starts in the system language when Pecie speaks it, in English otherwise', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-app-settings-locale-'))
    cleanupPaths.push(root)
    const polish = new AppSettingsService(path.join(root, 'pl'), path.join(root, 'documents'), 'pl-PL')
    expect((await polish.bootstrap()).settings.locale).toBe('pl-PL')
    expect(await polish.getLocale()).toBe('pl-PL')
    const dutch = new AppSettingsService(path.join(root, 'nl'), path.join(root, 'documents'), 'nl')
    expect((await dutch.bootstrap()).settings.locale).toBe('nl-NL')
    const japanese = new AppSettingsService(path.join(root, 'ja'), path.join(root, 'documents'), 'ja-JP')
    expect((await japanese.bootstrap()).settings.locale).toBe('en-US')
  })
})
