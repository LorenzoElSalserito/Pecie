import { describe, expect, it } from 'vitest'

import { SUPPORTED_LOCALES } from '../i18n'
import { enUS } from '../locales/en-US'
import { getManual, manualPlainText, manuals, manualTextParts } from './index'
import { displayShortcut, EDITING_SHORTCUTS, SHORTCUT_KEYS, STRUCTURE_SHORTCUTS } from './shortcuts'
import {
  MANUAL_CHAPTERS,
  SHORTCUT_IDS,
  UI_LABEL_TOKEN,
  type ManualContent,
  type ManualTopicId
} from './structure'

/**
 * Every function of the app and the manual topic that explains it. A new function gets a line here
 * and a topic in all eight languages; the tests below refuse a line without a topic.
 */
const FEATURE_TOPICS: Record<string, ManualTopicId> = {
  'first-run setup wizard': 'firstRun',
  'author profile': 'firstRun',
  'system language on first start': 'firstRun',
  'create a project': 'createProject',
  'project language for template texts': 'createProject',
  'project templates': 'templates',
  'recent projects and quick resume': 'openProjects',
  'open an existing project': 'openProjects',
  'remove a recent project, unavailable folders': 'openProjects',
  'archive, restore and delete projects': 'manageProjects',
  'recovery mode for damaged projects': 'recoverProject',
  'workspace layout and side panels': 'editor',
  'project views': 'editor',
  'formatting bar': 'formatting',
  'formatting keyboard shortcuts': 'formatting',
  'write, preview and split view': 'editorViews',
  'autosave and manual save': 'saving',
  'focus mode': 'focusModes',
  'typewriter mode': 'focusModes',
  'word count and word goals': 'wordGoal',
  'session progress': 'wordGoal',
  'app font and font picker': 'fonts',
  'inline fonts in documents': 'fonts',
  'image insertion': 'images',
  'bring external images into the project': 'images',
  'diagrams, mind maps and charts': 'visualBlocks',
  'links between pages': 'pageLinks',
  backlinks: 'pageLinks',
  'page outline': 'pageOutline',
  'estimated page ends': 'pageMarkers',
  'binder: add pages and folders': 'structure',
  'binder: drag and drop, move in and out, delete': 'structure',
  'new page from template or duplicate': 'structure',
  'binder keyboard navigation': 'structureKeyboard',
  'page status, tags, summary, include in export': 'pageDetails',
  'writing hub and support notes': 'writingHub',
  'drag notes into a page': 'writingHub',
  outliner: 'outliner',
  corkboard: 'corkboard',
  'scrivenings reading and editing': 'scrivenings',
  'global search': 'search',
  'search filters': 'search',
  'saved searches': 'search',
  'research notes, PDFs and links': 'researchView',
  'reference documents and attachments': 'referenceDocuments',
  'PDF, e-book, spreadsheet and slide viewers': 'referenceDocuments',
  'citation autocomplete and bibliography': 'citations',
  'citation profiles and diagnostics': 'citations',
  'timeline, checkpoints and milestones': 'timeline',
  'timeline repair': 'timeline',
  'compare versions': 'compareRestore',
  'restore a document or a passage': 'compareRestore',
  'expert tools: history, tags, guided reset, logs': 'expertTools',
  'export formats and scope': 'export',
  'export preview': 'exportPreview',
  'export components': 'exportComponents',
  'secure share packages': 'share',
  'settings: workspace, author, language': 'settingsGeneral',
  'theme, zoom and font': 'appearance',
  'preview modes': 'previewModes',
  'privacy dashboard and cleanup': 'privacyData',
  'prepare uninstall': 'privacyData',
  templatePacks: 'templatePacks',
  plugins: 'plugins',
  'AI assistants: access and connection': 'aiAssistants',
  'expert mode': 'expertMode',
  'guide center and guided tours': 'helpAndSupport',
  'bug report and data folder': 'helpAndSupport',
  'app info and monthly support': 'helpAndSupport'
}

const topicIds = MANUAL_CHAPTERS.flatMap((chapter) => chapter.topics) as ManualTopicId[]

/** Every sentence of a manual that a reader sees, without the Markdown examples. */
function proseOf(manual: ManualContent): string[] {
  return [
    manual.intro,
    manual.searchLabel,
    manual.searchEmpty,
    manual.chaptersLabel,
    manual.stepsHeading,
    manual.tipsHeading,
    ...Object.values(manual.chapters).flatMap((chapter) => [chapter.title, chapter.intro]),
    ...Object.values(manual.topics).flatMap((topic) => [
      topic.title,
      topic.summary,
      ...topic.steps,
      ...topic.tips
    ]),
    ...manual.markdown.intro,
    ...manual.markdown.notes,
    ...manual.markdown.sections.flatMap((section) => [
      section.title,
      section.intro ?? '',
      ...section.items.flatMap((item) => [item.title, item.description])
    ]),
    manual.shortcuts.note,
    manual.shortcuts.editingTitle,
    manual.shortcuts.structureTitle,
    ...Object.values(manual.shortcuts.labels)
  ].filter((text) => text !== '')
}

function uiKeysOf(text: string): string[] {
  return [...text.matchAll(UI_LABEL_TOKEN)].map((match) => match[1] ?? '')
}

describe('user manual', () => {
  it('explains every function of the app in a topic that exists', () => {
    for (const [feature, topic] of Object.entries(FEATURE_TOPICS)) {
      expect(topicIds, feature).toContain(topic)
    }
    expect(topicIds.filter((topic) => !Object.values(FEATURE_TOPICS).includes(topic))).toEqual([])
    expect(new Set(topicIds).size).toBe(topicIds.length)
  })

  it('is complete in every language: every chapter, every topic, at least one step each', () => {
    expect(Object.keys(manuals).sort()).toEqual([...SUPPORTED_LOCALES].sort())
    for (const locale of SUPPORTED_LOCALES) {
      const manual = manuals[locale]
      expect(Object.keys(manual.chapters).sort(), locale).toEqual(
        MANUAL_CHAPTERS.map((chapter) => chapter.id).sort()
      )
      expect(Object.keys(manual.topics).sort(), locale).toEqual([...topicIds].sort())
      for (const topic of topicIds) {
        const entry = manual.topics[topic]
        expect(entry.title.trim(), `${locale} ${topic}`).not.toBe('')
        expect(entry.summary.trim(), `${locale} ${topic}`).not.toBe('')
        expect(entry.steps.length, `${locale} ${topic}`).toBeGreaterThan(0)
        expect(entry.steps.length, `${locale} ${topic} steps`).toBe(
          manuals['en-US'].topics[topic].steps.length
        )
        expect(entry.tips.length, `${locale} ${topic} tips`).toBe(
          manuals['en-US'].topics[topic].tips.length
        )
      }
      for (const text of proseOf(manual)) expect(text.trim(), locale).not.toBe('')
    }
  })

  it('names only interface controls that exist, and the same ones in every language', () => {
    const english = manuals['en-US']
    for (const locale of SUPPORTED_LOCALES) {
      const manual = manuals[locale]
      for (const topic of topicIds) {
        const keys = (entry: ManualContent['topics'][ManualTopicId]): string[] =>
          [entry.summary, ...entry.steps, ...entry.tips].flatMap(uiKeysOf).sort()
        const used = keys(manual.topics[topic])
        expect(used, `${locale} ${topic}`).toEqual(keys(english.topics[topic]))
        for (const key of used) {
          expect(enUS, `${locale} ${topic} {ui.${key}}`).toHaveProperty(key)
          expect((enUS as Record<string, string>)[key], key).not.toMatch(/\{/)
        }
      }
    }
  })

  it('is translated: no topic is left in English', () => {
    const english = manuals['en-US']
    for (const locale of SUPPORTED_LOCALES.filter((entry) => entry !== 'en-US')) {
      for (const topic of topicIds) {
        expect(manuals[locale].topics[topic].summary, `${locale} ${topic}`).not.toBe(
          english.topics[topic].summary
        )
        expect(manuals[locale].topics[topic].steps[0], `${locale} ${topic}`).not.toBe(
          english.topics[topic].steps[0]
        )
      }
      expect(manuals[locale].markdown.intro[0], locale).not.toBe(english.markdown.intro[0])
      for (const id of SHORTCUT_IDS.filter((entry) => !['bold', 'link'].includes(entry))) {
        expect(manuals[locale].shortcuts.labels[id], `${locale} ${id}`).not.toBe('')
      }
    }
  })

  it('keeps the same Markdown examples in every language', () => {
    const english = manuals['en-US'].markdown
    for (const locale of SUPPORTED_LOCALES) {
      const markdown = manuals[locale].markdown
      expect(
        markdown.sections.map((section) => section.items.length),
        locale
      ).toEqual(english.sections.map((section) => section.items.length))
      markdown.sections.forEach((section, sectionIndex) =>
        section.items.forEach((item, itemIndex) => {
          const reference = english.sections[sectionIndex]?.items[itemIndex]
          expect(item.rendered, `${locale} ${item.title}`).toBe(reference?.rendered)
          // The marks are the lesson: translated example words must keep every one of them.
          const marks = (snippet: string): string => snippet.replace(/[\p{L}\p{N}\s,.'’-]/gu, '')
          expect(marks(item.snippet), `${locale} ${item.title}`).toBe(
            marks(reference?.snippet ?? '')
          )
        })
      )
    }
  })

  it('writes French with non-breaking spaces before high punctuation and inside guillemets', () => {
    for (const text of proseOf(manuals['fr-FR'])) {
      expect(text).not.toMatch(/\S [:;?!»]/)
      expect(text).not.toMatch(/« /)
    }
  })

  it('fills control names in the interface language and keeps them searchable', () => {
    const sentence = 'Choose {ui.export} in the header.'
    expect(manualTextParts('en-US', sentence)).toEqual([
      { kind: 'text', text: 'Choose ' },
      { kind: 'ui', text: 'Export' },
      { kind: 'text', text: ' in the header.' }
    ])
    expect(manualPlainText('it-IT', '{ui.settings}')).toBe('Impostazioni')
    expect(getManual('pl-PL')).toBe(manuals['pl-PL'])
  })

  it('lists every shortcut once, with key names of the language', () => {
    expect([...EDITING_SHORTCUTS, ...STRUCTURE_SHORTCUTS].sort()).toEqual([...SHORTCUT_IDS].sort())
    for (const id of SHORTCUT_IDS) expect(SHORTCUT_KEYS[id], id).toBeTruthy()
    expect(displayShortcut('Ctrl+Shift+X', manuals['de-DE'].shortcuts.keyNames)).toBe(
      'Strg+Umschalt+X'
    )
    expect(displayShortcut('Home / End', manuals['en-US'].shortcuts.keyNames)).toBe('Home / End')
    expect(displayShortcut('Ctrl+B', manuals['it-IT'].shortcuts.keyNames)).toBe('Ctrl+B')
  })
})
