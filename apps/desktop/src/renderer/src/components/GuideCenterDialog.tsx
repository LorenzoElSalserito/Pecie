import { useEffect, useState } from 'react'

import { Button, Dialog } from '@pecie/ui'

import { t } from '../i18n'
import { getManual } from '../manual'
import { displayShortcut, EDITING_SHORTCUTS, SHORTCUT_KEYS, STRUCTURE_SHORTCUTS } from '../manual/shortcuts'
import { CopyableSnippet } from './CopyableSnippet'
import { ManualSection } from './guide/ManualSection'
import { renderPreviewMarkdown } from './preview-markdown'
import type { GuideCenterDialogProps, GuideCenterSection } from './types'
import { sanitizeRenderedMarkdown } from './utils'

/** The examples are drawn as the editor preview draws them; they link to no page of a project. */
const NO_PAGES: ReadonlyMap<string, string> = new Map()

type SidebarSection = {
  id: GuideCenterSection
  label: string
}

export function GuideCenterDialog({
  open,
  locale,
  initialSection,
  tutorialProgress,
  onStartTutorial,
  onResetTutorial,
  onClose
}: GuideCenterDialogProps): React.JSX.Element | null {
  const [activeSection, setActiveSection] = useState<GuideCenterSection>(initialSection)

  useEffect(() => {
    if (open) {
      setActiveSection(initialSection)
    }
  }, [initialSection, open])

  const manual = getManual(locale)
  const markdownGuide = manual.markdown
  const sidebarSections: SidebarSection[] = [
    { id: 'quick-start', label: t(locale, 'guideCenterSectionQuickStart') },
    { id: 'manual', label: t(locale, 'guideCenterSectionManual') },
    { id: 'ui-tour', label: t(locale, 'guideCenterSectionUiTour') },
    { id: 'markdown-guide', label: t(locale, 'guideCenterSectionMarkdown') },
    { id: 'shortcuts', label: t(locale, 'guideCenterSectionShortcuts') }
  ]

  const homeSteps = Array.from({ length: 8 }, (_, index) => ({
    title: t(locale, `homeGuideStep${index + 1}Title`),
    body: t(locale, `homeGuideStep${index + 1}Body`)
  }))
  const checklist = Array.from({ length: 5 }, (_, index) => t(locale, `homeGuideChecklist${index + 1}`))
  const knowledgeBlocks = [
    { title: t(locale, 'guideBlockBinderTitle'), body: t(locale, 'guideBlockBinderBody') },
    { title: t(locale, 'guideBlockWorkspaceTitle'), body: t(locale, 'guideBlockWorkspaceBody') },
    { title: t(locale, 'guideBlockWritingHubTitle'), body: t(locale, 'guideBlockWritingHubBody') },
    { title: t(locale, 'guideBlockExportTitle'), body: t(locale, 'guideBlockExportBody') }
  ]
  const shortcutGroups = [
    { title: manual.shortcuts.editingTitle, ids: EDITING_SHORTCUTS },
    { title: manual.shortcuts.structureTitle, ids: STRUCTURE_SHORTCUTS }
  ].map((group) => ({
    title: group.title,
    items: group.ids.map((id) => ({ id, label: manual.shortcuts.labels[id], shortcut: displayShortcut(SHORTCUT_KEYS[id], manual.shortcuts.keyNames) }))
  }))
  const tutorialCards = [
    {
      id: 'launcher-basics',
      title: t(locale, 'tutorialLauncherTitle'),
      body: t(locale, 'tutorialLauncherBody')
    },
    {
      id: 'workspace-basics',
      title: t(locale, 'tutorialWorkspaceTitle'),
      body: t(locale, 'tutorialWorkspaceBody')
    },
    {
      id: 'timeline-basics',
      title: t(locale, 'tutorialTimelineTitle'),
      body: t(locale, 'tutorialTimelineBody')
    },
    {
      id: 'export-basics',
      title: t(locale, 'tutorialExportTitle'),
      body: t(locale, 'tutorialExportBody')
    }
  ]

  if (!open) {
    return null
  }

  return (
    <Dialog open={open} onClose={onClose} size="wide" icon="compass" title={t(locale, 'guideCenterTitle')}>
      <div className="guide-center">
        <aside className="guide-center__sidebar" aria-label={t(locale, 'guideCenterSidebarLabel')}>
          {sidebarSections.map((section) => (
            <button
              aria-current={activeSection === section.id ? 'page' : undefined}
              className={`guide-center__nav-item${activeSection === section.id ? ' guide-center__nav-item--active' : ''}`}
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              type="button"
            >
              {section.label}
            </button>
          ))}
        </aside>

        <div className="guide-center__content">
          {activeSection === 'quick-start' ? (
            <div className="dialog-form">
              <section className="context-card context-card--soft guide-intro">
                <p>{t(locale, 'guideCenterQuickStartIntro')}</p>
                <p>{t(locale, 'homeGuideIntro')}</p>
              </section>

              <section className="guide-section">
                <div className="guide-section__header">
                  <h3>{t(locale, 'homeGuideFlowTitle')}</h3>
                  <p>{t(locale, 'homeGuideFlowBody')}</p>
                </div>
                <div className="guide-grid guide-grid--dense">
                  {homeSteps.map((step, index) => (
                    <article className="guide-card" key={step.title}>
                      <div className="stack-list stack-list--tight">
                        <h4>{`${index + 1}. ${step.title}`}</h4>
                        <p>{step.body}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section className="context-card">
                <h3>{t(locale, 'homeGuideChecklistTitle')}</h3>
                <p>{t(locale, 'homeGuideChecklistBody')}</p>
                <ul className="stack-list stack-list--tight">
                  {checklist.map((entry) => (
                    <li key={entry}>
                      <span>{entry}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          ) : null}

          {activeSection === 'ui-tour' ? (
            <div className="dialog-form">
              <section className="context-card context-card--soft guide-intro">
                <p>{t(locale, 'guideCenterUiTourIntro')}</p>
              </section>
              <section className="guide-grid guide-grid--dense">
                {tutorialCards.map((tutorial) => {
                  const completed = tutorialProgress.completedTutorialIds.includes(tutorial.id)
                  const skipped = tutorialProgress.skippedTutorialIds.includes(tutorial.id)
                  const resumable = tutorialProgress.activeSession?.tutorialId === tutorial.id

                  return (
                    <article className="guide-card" key={tutorial.id}>
                      <div className="stack-list stack-list--tight">
                        <h4>{tutorial.title}</h4>
                        <p>{tutorial.body}</p>
                        <p>{completed ? t(locale, 'tutorialStatusCompleted') : resumable ? t(locale, 'tutorialStatusResumable') : t(locale, 'tutorialStatusNotStarted')}</p>
                        <div className="dialog-actions dialog-actions--inline">
                          <Button onClick={() => onStartTutorial(tutorial.id)} size="sm" type="button" variant="secondary">
                            {resumable ? t(locale, 'tutorialResume') : completed || skipped ? t(locale, 'tutorialReplay') : t(locale, 'openTutorial')}
                          </Button>
                          {completed || skipped || resumable ? (
                            <Button onClick={() => onResetTutorial(tutorial.id)} size="sm" type="button" variant="ghost">
                              {t(locale, 'tutorialReset')}
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </section>
              <div className="guide-grid guide-grid--dense">
                {knowledgeBlocks.map((block) => (
                  <article className="guide-card" key={block.title}>
                    <h4>{block.title}</h4>
                    <p>{block.body}</p>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          {activeSection === 'markdown-guide' ? (
            <div className="dialog-form">
              <section className="context-card context-card--soft guide-intro">
                {markdownGuide.intro.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </section>

              <div className="guide-sections">
                {markdownGuide.sections.map((section) => (
                  <section className="guide-section" key={section.title}>
                    <div className="guide-section__header">
                      <h3>{section.title}</h3>
                      {section.intro ? <p>{section.intro}</p> : null}
                    </div>
                    <div className="guide-grid guide-grid--dense">
                      {section.items.map((item) => (
                        <article className="guide-card" key={`${section.title}-${item.title}`}>
                          <div className="stack-list stack-list--tight">
                            <h4>{item.title}</h4>
                            <p>{item.description}</p>
                          </div>
                          <div className={`guide-example-pair${item.rendered === false ? ' guide-example-pair--source' : ''}`}>
                            <CopyableSnippet code={item.snippet} locale={locale} />
                            {item.rendered === false ? null : (
                              <div
                                className="guide-example-rendered"
                                dangerouslySetInnerHTML={{
                                  // An example shows how a heading looks; it is not a heading of this dialog.
                                  __html: sanitizeRenderedMarkdown(renderPreviewMarkdown(item.snippet, NO_PAGES, () => '')).replace(
                                    /<(\/?)h([1-6])\b/g,
                                    (_match, closing: string) => (closing ? '</div' : '<div class="guide-example-heading"')
                                  )
                                }}
                              />
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              <section className="context-card">
                <h3>{t(locale, 'guideFinalNotes')}</h3>
                <ul className="stack-list stack-list--tight">
                  {markdownGuide.notes.map((note) => (
                    <li key={note}>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          ) : null}

          {activeSection === 'manual' ? <ManualSection locale={locale} /> : null}

          {activeSection === 'shortcuts' ? (
            <div className="dialog-form">
              <section className="context-card context-card--soft guide-intro">
                <p>{t(locale, 'guideCenterShortcutsIntro')}</p>
                <p>{manual.shortcuts.note}</p>
              </section>
              <div className="guide-grid guide-grid--dense">
                {shortcutGroups.map((group) => (
                  <section className="context-card" key={group.title}>
                    <div className="guide-section__header">
                      <h3>{group.title}</h3>
                    </div>
                    <div className="guide-shortcuts">
                      {group.items.map((item) => (
                        <div className="guide-shortcuts__item" key={item.id}>
                          <span>{item.label}</span>
                          <kbd>{item.shortcut}</kbd>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="dialog-actions dialog-actions--end">
        <Button onClick={onClose} size="sm" type="button" variant="ghost">
          {t(locale, 'cancel')}
        </Button>
      </div>
    </Dialog>
  )
}
