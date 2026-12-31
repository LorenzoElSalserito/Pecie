import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  AppBootstrapResponse,
  AppSettings,
  BinderNode,
  InspectProjectHealthResponse,
  OpenProjectResponse,
  SupportedLocale
} from '@pecie/schemas'
import { ThemeProvider } from '@pecie/ui'

import { ExportDialog } from './components/ExportDialog'
import { GuideCenterDialog } from './components/GuideCenterDialog'
import { InfoDialog } from './components/InfoDialog'
import { Launcher } from './components/Launcher'
import { MonthlySupportDialog } from './components/MonthlySupportDialog'
import { OnboardingOverlay } from './components/OnboardingOverlay'
import { OpenProjectDialog } from './components/OpenProjectDialog'
import { ProjectLibraryDialog } from './components/ProjectLibraryDialog'
import { RecoveryDialog } from './components/RecoveryDialog'
import { SettingsDialog } from './components/SettingsDialog'
import { ShareDialog } from './components/ShareDialog'
import { SetupWizard } from './components/SetupWizard'
import { ToastViewport } from './components/ToastViewport'
import type { GuideCenterSection, LoadedProject, ToastItem, ToastTone } from './components/types'
import { createToast, describeError, logEvent, PROJECT_PROBLEM_KEYS } from './components/utils'
import { Workspace } from './components/Workspace'
import { t } from './i18n'
import { useLeaving } from './hooks/useLeaving'
import desktopPackage from '../../../package.json'

function AppShell(): React.JSX.Element {
  const [bootstrap, setBootstrap] = useState<AppBootstrapResponse | null>(null)
  const [project, setProject] = useState<LoadedProject>(null)
  const [selectedNode, setSelectedNode] = useState<BinderNode | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isOpenDialogOpen, setIsOpenDialogOpen] = useState(false)
  const [isProjectLibraryOpen, setIsProjectLibraryOpen] = useState(false)
  const [isExportOpen, setIsExportOpen] = useState(false)
  const [isShareOpen, setIsShareOpen] = useState(false)
  const [isGuideCenterOpen, setIsGuideCenterOpen] = useState(false)
  const [guideCenterSection, setGuideCenterSection] = useState<GuideCenterSection>('quick-start')
  const [isInfoOpen, setIsInfoOpen] = useState(false)
  const [activeTutorialId, setActiveTutorialId] = useState<string | null>(null)
  const [settingsPreview, setSettingsPreview] = useState<Pick<AppSettings, 'theme' | 'fontPreference' | 'uiZoom'> | null>(null)
  const lastToastRef = useRef<{ message: string; tone: ToastTone; at: number } | null>(null)
  const supportCheckedRef = useRef(false)
  const [isSupportOpen, setIsSupportOpen] = useState(false)
  const [recoveryTarget, setRecoveryTarget] = useState<{ projectPath: string; health: InspectProjectHealthResponse } | null>(null)

  const readyForSupport = Boolean(bootstrap && !bootstrap.firstRun && (
    bootstrap.settings.onboardingCompleted ||
    bootstrap.settings.tutorialProgress.completedTutorialIds.includes('launcher-basics') ||
    bootstrap.settings.tutorialProgress.skippedTutorialIds.includes('launcher-basics')
  )) && activeTutorialId === null && !isSettingsOpen && !isGuideCenterOpen && !isInfoOpen &&
    !isOpenDialogOpen && !isProjectLibraryOpen && !isExportOpen && !isShareOpen

  useEffect(() => {
    if (!readyForSupport || supportCheckedRef.current) return
    supportCheckedRef.current = true
    void window.pecie.invokeSafe('support:claimMonthlyReminder', {})
      .then((response) => setIsSupportOpen(response.show))
      .catch(() => { /* An optional appeal never interrupts access to local work. */ })
  }, [readyForSupport])

  const loadBootstrap = useCallback(async () => {
    const response = await window.pecie.invokeSafe('settings:bootstrap', {})
    setBootstrap(response)
  }, [])

  const pushToast = useCallback((message: string, tone: ToastTone = 'success') => {
    const now = Date.now()
    const lastToast = lastToastRef.current
    if (lastToast && lastToast.message === message && lastToast.tone === tone && now - lastToast.at < 1600) {
      return
    }
    lastToastRef.current = { message, tone, at: now }
    setToasts((currentToasts) => [...currentToasts, createToast(message, tone)])
  }, [])

  const dismissToast = useCallback((toastId: string) => {
    setToasts((currentToasts) => currentToasts.filter((toast) => toast.id !== toastId))
  }, [])

  useEffect(() => {
    void loadBootstrap()
  }, [loadBootstrap])

  const settings = bootstrap?.settings
  const locale = settings?.locale ?? 'en-US'

  // The document language follows the UI locale so assistive tech picks the right voice and hyphenation.
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const leaveWindow = useLeaving(locale, pushToast, 'pendingTextNotSavedOnClose')
  useEffect(() => window.pecie.onWindowClosing(leaveWindow), [leaveWindow])
  const leaveProject = useLeaving(locale, pushToast, 'pendingTextNotSavedOnLeave')

  const saveSettings = useCallback(
    async (nextSettings: AppSettings) => {
      const response = await window.pecie.invokeSafe('settings:save', { settings: nextSettings })
      await logEvent('info', 'settings', 'settings-save-request', 'Renderer requested settings save.', {
        locale: response.settings.locale,
        theme: response.settings.theme
      })
      setBootstrap((currentBootstrap) =>
        currentBootstrap
          ? { ...currentBootstrap, settings: response.settings, firstRun: !response.settings.authorProfile.name.trim() }
          : null
      )
      setSettingsPreview(null)
      setIsSettingsOpen(false)
      pushToast(t(response.settings.locale, 'toastSettingsSaved'))
    },
    [pushToast]
  )

  const updateSettingsSilently = useCallback(async (nextSettings: AppSettings) => {
    const response = await window.pecie.invokeSafe('settings:save', { settings: nextSettings })
    setBootstrap((currentBootstrap) =>
      currentBootstrap
        ? { ...currentBootstrap, settings: response.settings, firstRun: !response.settings.authorProfile.name.trim() }
        : null
    )
  }, [])

  const openProject = useCallback(
    async (projectPath: string) => {
      await logEvent('info', 'navigation', 'open-project-request', 'Renderer requested project open.', { projectPath })
      if (!(await leaveProject())) return
      let openedProject: OpenProjectResponse
      try {
        openedProject = await window.pecie.invokeSafe('project:open', { projectPath })
      } catch {
        // A damaged project gets the recovery offer; anything else becomes a plain message.
        const health = await window.pecie.invokeSafe('project:inspectHealth', { projectPath })
        if (health.status === 'damaged') {
          setIsOpenDialogOpen(false)
          setIsProjectLibraryOpen(false)
          setRecoveryTarget({ projectPath, health })
          return
        }
        throw new Error(t(locale, health.status === 'missing' ? 'projectOpenMissing' : 'projectOpenFailed'))
      }
      setProject(openedProject)
      setSelectedNode(null)
      setIsOpenDialogOpen(false)
      await loadBootstrap()
      pushToast(
        t(openedProject.manifest.language as SupportedLocale, 'toastWelcomeBackProject', {
          project: openedProject.manifest.title
        }),
        'info'
      )
    },
    [leaveProject, loadBootstrap, locale, pushToast]
  )

  const recoverProject = useCallback(async () => {
    if (!recoveryTarget || !settings) return
    const { projectPath } = recoveryTarget
    const response = await window.pecie.invokeSafe('project:recover', {
      projectPath,
      language: locale,
      authorProfile: settings.authorProfile,
      labels: {
        folderTitle: t(locale, 'recoveryFolderTitle'),
        reportTitle: t(locale, 'recoveryReportTitle'),
        reportIntro: t(locale, 'recoveryReportIntro', {
          date: new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(new Date()),
          source: projectPath
        }),
        problemsHeading: t(locale, 'recoveryReportProblems'),
        problems: Object.fromEntries(
          Object.entries(PROJECT_PROBLEM_KEYS).map(([problem, key]) => [problem, t(locale, key)])
        ) as Record<keyof typeof PROJECT_PROBLEM_KEYS, string>,
        recoveredHeading: t(locale, 'recoveryReportRecovered'),
        skippedHeading: t(locale, 'recoveryReportSkipped'),
        skippedTooLarge: t(locale, 'recoverySkippedTooLarge'),
        skippedUnreadable: t(locale, 'recoverySkippedUnreadable'),
        none: t(locale, 'recoveryNone')
      }
    })
    setRecoveryTarget(null)
    await openProject(response.projectPath)
    pushToast(t(locale, 'toastProjectRecovered', { count: String(response.recoveredFiles.length) }))
  }, [locale, openProject, pushToast, recoveryTarget, settings])

  const archiveProject = useCallback(
    async (projectPath: string) => {
      if (!(await leaveProject())) return
      await window.pecie.invokeSafe('project:archive', { projectPath, workspaceDirectory: settings?.workspaceDirectory ?? '' })
      if (project?.projectPath === projectPath) {
        setProject(null)
        setSelectedNode(null)
      }
      await loadBootstrap()
      pushToast(t(locale, 'toastProjectArchived'))
    },
    [leaveProject, loadBootstrap, locale, project?.projectPath, pushToast, settings?.workspaceDirectory]
  )

  const restoreProject = useCallback(
    async (projectPath: string) => {
      await window.pecie.invokeSafe('project:restore', { projectPath, workspaceDirectory: settings?.workspaceDirectory ?? '' })
      await loadBootstrap()
      pushToast(t(locale, 'toastProjectRestored'))
    },
    [loadBootstrap, locale, pushToast, settings?.workspaceDirectory]
  )

  const deleteProject = useCallback(
    async (projectPath: string) => {
      await window.pecie.invokeSafe('project:delete', { projectPath })
      if (project?.projectPath === projectPath) {
        setProject(null)
        setSelectedNode(null)
      }
      await loadBootstrap()
      pushToast(t(locale, 'toastProjectDeleted'))
    },
    [loadBootstrap, locale, project?.projectPath, pushToast]
  )

  if (!bootstrap || !settings) {
    return <main className="app-loading">{t(locale, 'loadingApp')}</main>
  }

  const onboardingTutorialId = 'launcher-basics'
  const onboardingTutorialDismissed =
    settings.tutorialProgress.completedTutorialIds.includes(onboardingTutorialId) ||
    settings.tutorialProgress.skippedTutorialIds.includes(onboardingTutorialId)
  const onboardingOpen =
    !settings.onboardingCompleted &&
    !bootstrap.firstRun &&
    !project &&
    !onboardingTutorialDismissed
  const tutorialOverlayOpen = onboardingOpen || activeTutorialId !== null
  const tutorialId = activeTutorialId ?? onboardingTutorialId
  const tutorialSession = settings.tutorialProgress.activeSession
  const initialTutorialStepIndex = tutorialSession?.tutorialId === tutorialId ? tutorialSession.stepIndex : 0
  const effectiveSettings = settingsPreview ? { ...settings, ...settingsPreview } : settings

  return (
    <ThemeProvider
      defaultMode={effectiveSettings.theme}
      fontPreference={effectiveSettings.fontPreference}
      uiZoom={effectiveSettings.uiZoom}
    >
      <>
        <ToastViewport dismissLabel={t(locale, 'dismissToast')} onDismiss={dismissToast} toasts={toasts} />
        <GuideCenterDialog
          initialSection={guideCenterSection}
          locale={locale}
          onStartTutorial={(nextTutorialId) => {
            const hasActiveSession = settings.tutorialProgress.activeSession?.tutorialId === nextTutorialId
            void updateSettingsSilently({
              ...settings,
              tutorialProgress: {
                completedTutorialIds: settings.tutorialProgress.completedTutorialIds.filter((id) => id !== nextTutorialId),
                skippedTutorialIds: settings.tutorialProgress.skippedTutorialIds.filter((id) => id !== nextTutorialId),
                lastTutorialId: nextTutorialId,
                activeSession: hasActiveSession
                  ? settings.tutorialProgress.activeSession
                  : {
                      tutorialId: nextTutorialId,
                      stepIndex: 0,
                      status: 'running'
                    }
              }
            })
            setIsGuideCenterOpen(false)
            setActiveTutorialId(nextTutorialId)
          }}
          onResetTutorial={(nextTutorialId) => {
            void updateSettingsSilently({
              ...settings,
              tutorialProgress: {
                completedTutorialIds: settings.tutorialProgress.completedTutorialIds.filter((id) => id !== nextTutorialId),
                skippedTutorialIds: settings.tutorialProgress.skippedTutorialIds.filter((id) => id !== nextTutorialId),
                lastTutorialId: settings.tutorialProgress.lastTutorialId === nextTutorialId ? undefined : settings.tutorialProgress.lastTutorialId,
                activeSession:
                  settings.tutorialProgress.activeSession?.tutorialId === nextTutorialId
                    ? undefined
                    : settings.tutorialProgress.activeSession
              }
            })
          }}
          onClose={() => setIsGuideCenterOpen(false)}
          open={isGuideCenterOpen}
          tutorialProgress={settings.tutorialProgress}
        />
        <InfoDialog locale={locale} onClose={() => setIsInfoOpen(false)} open={isInfoOpen} version={desktopPackage.version} />
        {isSupportOpen && readyForSupport ? <MonthlySupportDialog locale={locale} onClose={() => setIsSupportOpen(false)} /> : null}
        <a className="skip-link" href="#app-main-content">
          {t(locale, 'skipToContent')}
        </a>

        <div id="app-main-content">
          {bootstrap.firstRun ? (
            <SetupWizard bootstrap={bootstrap} onComplete={saveSettings} onPreviewChange={setSettingsPreview} />
          ) : project ? (
            <Workspace
              appSettings={effectiveSettings}
              authorProfile={effectiveSettings.authorProfile}
              locale={locale}
              // A save that ends after another project has opened keeps the path of its own.
              key={project.projectPath}
              onBackToProjects={async () => {
                if (!(await leaveProject())) return
                void logEvent('info', 'navigation', 'back-to-projects', 'Returned to project home.')
                setProject(null)
                void loadBootstrap()
              }}
              onManageProjects={() => setIsProjectLibraryOpen(true)}
              onManualDocumentSaved={() => pushToast(t(locale, 'toastDocumentSaved'))}
              onNewProject={async () => {
                if (await leaveProject()) setProject(null)
              }}
              onNotify={pushToast}
              onOpenExport={() => setIsExportOpen(true)}
              onOpenShare={() => setIsShareOpen(true)}
              onOpenGuide={() => {
                setGuideCenterSection('manual')
                setIsGuideCenterOpen(true)
              }}
              onOpenProject={() => setIsOpenDialogOpen(true)}
              onOpenSettings={() => setIsSettingsOpen(true)}
              // An answer that comes once the project was left must not open it again.
              onProjectChange={(next) => setProject((current) => (current && next && current.projectPath === next.projectPath ? next : current))}
              onUpdateAppSettings={updateSettingsSilently}
              onSelectionChange={setSelectedNode}
              project={project}
            />
          ) : (
            <Launcher
              appVersion={desktopPackage.version}
              quickResume={bootstrap.quickResume}
              recentProjects={bootstrap.recentProjects}
              onForgetRecentProject={async (projectPath) => {
                await updateSettingsSilently({ ...settings, recentProjectPaths: settings.recentProjectPaths.filter((entry) => entry !== projectPath) })
                await loadBootstrap()
              }}
              onOpenGuide={() => {
                setGuideCenterSection('quick-start')
                setIsGuideCenterOpen(true)
              }}
              onOpenInfo={() => setIsInfoOpen(true)}
              onOpenProjectDialog={() => setIsOpenDialogOpen(true)}
              onOpenProjectLibrary={() => setIsProjectLibraryOpen(true)}
              onOpenRecentProject={(projectPath) =>
                openProject(projectPath).catch((error: unknown) => pushToast(describeError(locale, error, 'projectOpenFailed'), 'error'))
              }
              onOpenSettings={() => setIsSettingsOpen(true)}
              onProjectCreated={(createdProject) => {
                void logEvent('info', 'project', 'project-created-ui', 'Project created from launcher.', {
                  projectPath: createdProject.projectPath
                })
                setProject(createdProject)
                setSelectedNode(null)
                void loadBootstrap()
                pushToast(t(createdProject.manifest.language as SupportedLocale, 'toastProjectCreated'))
              }}
              settings={settings}
            />
          )}
        </div>

        <SettingsDialog
          appDataDirectory={bootstrap.defaults.appDataDirectory}
          currentProjectKind={project?.project.documentKind}
          currentProjectPath={project?.projectPath}
          onClose={() => {
            setSettingsPreview(null)
            setIsSettingsOpen(false)
          }}
          onPrepareUninstall={async () => {
            const response = await window.pecie.invokeSafe('app:prepareUninstall', {})
            if (response.success) {
              pushToast(t(locale, 'toastUninstallPrepared'))
            }
          }}
          onPreviewChange={setSettingsPreview}
          onSave={saveSettings}
          open={isSettingsOpen}
          settings={settings}
        />

        <RecoveryDialog
          health={recoveryTarget?.health ?? null}
          locale={locale}
          onClose={() => setRecoveryTarget(null)}
          onRecover={recoverProject}
          projectPath={recoveryTarget?.projectPath ?? null}
        />

        <OpenProjectDialog
          locale={locale}
          onClose={() => setIsOpenDialogOpen(false)}
          onOpenProject={openProject}
          open={isOpenDialogOpen}
          recentProjectPaths={settings.recentProjectPaths}
          workspaceDirectory={settings.workspaceDirectory}
        />

        <ProjectLibraryDialog
          currentProjectPath={project?.projectPath}
          locale={locale}
          onArchiveProject={archiveProject}
          onClose={() => setIsProjectLibraryOpen(false)}
          onDeleteProject={deleteProject}
          onOpenProject={openProject}
          onRestoreProject={restoreProject}
          open={isProjectLibraryOpen}
          settings={settings}
        />

        <ExportDialog
          appSettings={settings}
          locale={locale}
          onClose={() => setIsExportOpen(false)}
          onUpdateAppSettings={updateSettingsSilently}
          open={isExportOpen}
          project={project}
          selectedNode={selectedNode}
          workspaceDirectory={settings.workspaceDirectory}
        />

        <ShareDialog
          locale={locale}
          onClose={() => setIsShareOpen(false)}
          onImportOpenedProject={openProject}
          open={isShareOpen}
          project={project}
          workspaceDirectory={settings.workspaceDirectory}
        />

        <OnboardingOverlay
          initialStepIndex={initialTutorialStepIndex}
          locale={locale}
          onProgress={(payload) =>
            void updateSettingsSilently({
              ...settings,
              tutorialProgress: {
                ...settings.tutorialProgress,
                lastTutorialId: payload.tutorialId,
                activeSession: payload
              }
            })
          }
          onDismiss={(result) =>
            void (async () => {
              const nextSettings: AppSettings = {
                ...settings,
                tutorialProgress: {
                  completedTutorialIds:
                    result === 'completed'
                      ? Array.from(new Set([...settings.tutorialProgress.completedTutorialIds, tutorialId]))
                      : settings.tutorialProgress.completedTutorialIds,
                  skippedTutorialIds:
                    result === 'skipped'
                      ? Array.from(new Set([...settings.tutorialProgress.skippedTutorialIds, tutorialId]))
                      : settings.tutorialProgress.skippedTutorialIds,
                  lastTutorialId: tutorialId,
                  activeSession: undefined
                },
                onboardingCompleted: tutorialId === onboardingTutorialId ? true : settings.onboardingCompleted
              }

              setActiveTutorialId(null)
              setBootstrap((currentBootstrap) =>
                currentBootstrap
                  ? { ...currentBootstrap, settings: nextSettings, firstRun: !nextSettings.authorProfile.name.trim() }
                  : null
              )
              await saveSettings(nextSettings)
            })()
          }
          open={tutorialOverlayOpen}
          tutorialId={tutorialId}
        />
      </>
    </ThemeProvider>
  )
}

export default function App(): React.JSX.Element {
  return <AppShell />
}
