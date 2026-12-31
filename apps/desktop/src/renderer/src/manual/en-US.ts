import type { ManualContent } from './structure'

/** The user manual in English: the reference every other language must match topic for topic. */
export const manualEnUS: ManualContent = {
  intro:
    'Every function of Pecie, chapter by chapter: what it is for, how to use it and what is useful to know.',
  searchLabel: 'Search the manual',
  searchEmpty: 'No topic matches your search.',
  chaptersLabel: 'Chapters',
  stepsHeading: 'How to do it',
  tipsHeading: 'Good to know',
  chapters: {
    start: {
      title: 'Getting started',
      intro: 'Set Pecie up once, create your first project and find your projects again.'
    },
    writing: {
      title: 'Writing',
      intro: 'The editor, its tools and everything that helps you write a page.'
    },
    organizing: {
      title: 'Organizing the project',
      intro:
        'Give the project a structure, describe each page and see the whole work from different angles.'
    },
    research: {
      title: 'Research and sources',
      intro: 'Keep notes, PDFs, reference documents and citations next to the text.'
    },
    history: {
      title: 'History and versions',
      intro: 'Every saved version stays available: compare, recover and mark the important moments.'
    },
    output: {
      title: 'Export and sharing',
      intro: 'Turn the project into finished files, or hand it to someone else safely.'
    },
    settings: {
      title: 'Settings and help',
      intro: 'Adapt Pecie to the way you work and look after your local data.'
    }
  },
  topics: {
    firstRun: {
      title: 'First start',
      summary:
        'The first time you open Pecie, a short setup asks where to keep your projects and who you are. You can change both later in {ui.settings}.',
      steps: [
        'Choose the {ui.workspaceLabel}: new projects are created there.',
        'Fill in your author profile. {ui.authorName} is required; role, institution and department are optional.',
        'Pick the interface language and the theme, then confirm. Pecie opens the start screen.'
      ],
      tips: [
        'Pecie starts in the language of your system when it is one of the eight it speaks.',
        'The author profile is reused in every project, for example on title pages.'
      ]
    },
    createProject: {
      title: 'Create a project',
      summary:
        'A project is a folder ending in .pe that holds your pages, notes, attachments and history. You create it from the start screen.',
      steps: [
        'Type the {ui.projectTitle}. Pecie suggests the folder name from it.',
        'Choose a {ui.template} from the cards; the panel on the right explains what each one prepares.',
        'Choose the {ui.projectLanguage}: page titles and starter text of the project are written in it.',
        'Check the {ui.destinationDirectory}, change it with {ui.browse} if needed, then choose {ui.startWriting}.'
      ],
      tips: [
        'The project language can differ from the interface language: you can write in Dutch with Pecie in English.',
        'Everything stays on your computer. Nothing is sent online.'
      ]
    },
    templates: {
      title: 'Templates',
      summary:
        'Each template starts the project with a structure suited to a kind of work: a blank project, thesis, scientific paper, book or essay, manual, journal, article, video script or screenplay.',
      steps: [
        'Read the card of a template: “Best for”, “Initial structure” and “What it prepares” describe it.',
        'Choose the closest one. Every page and folder it creates can be renamed, moved or deleted.',
        'Fill in the fields in square brackets, such as [Department], on the title page or project sheet.'
      ],
      tips: [
        'Every template includes a writing hub for notes and working material that are not exported.',
        'Pages you add later also start in the project language.'
      ]
    },
    openProjects: {
      title: 'Open projects and recent projects',
      summary:
        'The start screen lists your recent projects and lets you open any other project folder.',
      steps: [
        'Choose a recent project, or {ui.quickResume} to return to the last one.',
        'To open a project that is not in the list, choose {ui.openExisting} and pick its .pe folder.',
        'Remove a project from the list with the button next to it. The folder is not touched.'
      ],
      tips: [
        'A recent project whose folder was moved or deleted is marked as not available, with the reason.',
        'From inside a project, {ui.moreActions} offers {ui.openAnotherProject} and {ui.newProject}.'
      ]
    },
    manageProjects: {
      title: 'Archive, restore and delete projects',
      summary:
        '{ui.manageProjects} keeps the list of active projects short without losing anything.',
      steps: [
        'On the start screen choose {ui.manageProjects}.',
        'Choose {ui.archiveProject} to move a project out of the active list; {ui.restoreProject} brings it back.',
        'Choose {ui.deleteProject} only to remove the project folder from the disk. Pecie asks for confirmation first.'
      ],
      tips: [
        'Deleting removes all pages, attachments and history of the project and cannot be undone. Archive it if you are not sure.'
      ]
    },
    recoverProject: {
      title: 'Recover a damaged project',
      summary:
        'If the files that describe a project are missing or unreadable, Pecie explains what is wrong and can rebuild your texts as a new project.',
      steps: [
        'Open the project as usual. If it cannot be opened, a window lists the problems found.',
        'Choose {ui.recoveryAction}. Pecie creates a new project next to the damaged one with the texts it finds in docs/ and research/.',
        'Open the new project and read the recovery report: it lists what was recovered and what was not.'
      ],
      tips: ['The damaged folder is never changed, so you can still try other ways to recover it.']
    },
    editor: {
      title: 'The workspace',
      summary:
        'Inside a project the window has three areas: the structure on the left, the editor in the centre and the context panel on the right.',
      steps: [
        'Select a page in the structure to open it in the editor.',
        'Use {ui.showStructure} and {ui.showContextPanel} to show or hide the side panels when you need more room.',
        'Switch view with the tabs at the top: {ui.workspaceViewEditor}, {ui.workspaceViewResearch}, {ui.workspaceViewTimeline}, {ui.workspaceViewOutliner}, {ui.workspaceViewCorkboard} and {ui.workspaceViewScrivenings}.'
      ],
      tips: ['{ui.backToProjects} returns to the start screen; your work is saved first.']
    },
    formatting: {
      title: 'Format the text',
      summary:
        'Pages are written in Markdown, plain text with light marks for headings, emphasis and lists. The formatting bar writes the marks for you.',
      steps: [
        'Select some words, or place the cursor where you want to write.',
        'Choose a button in the formatting bar: heading, bold, italic, lists, quote, link, footnote, table and more.',
        'Or use the keyboard: each button shows its shortcut, such as Ctrl+B for bold (Cmd+B on macOS).'
      ],
      tips: [
        'The {ui.guideCenterSectionMarkdown} section of this guide shows every mark with an example you can copy.'
      ]
    },
    editorViews: {
      title: 'Write, preview or both',
      summary: 'The editor shows the text as you write it, as it will look, or both side by side.',
      steps: [
        'Choose {ui.editorViewWrite} to write the Markdown text.',
        'Choose {ui.editorViewPreview} to read the page formatted, with images, tables and diagrams.',
        'Choose {ui.editorViewSplit} to write on one side and see the result on the other.'
      ],
      tips: ['In the preview a link to another page opens that page.']
    },
    saving: {
      title: 'Saving',
      summary:
        'Pecie saves your page by itself while you write. Saving by hand also records a version in the timeline.',
      steps: [
        'Write: after a short pause the page is saved automatically.',
        'Choose {ui.saveNow} or press Ctrl+S (Cmd+S on macOS) when you reach a point worth keeping: Pecie saves and records a checkpoint.',
        'Watch the status bar: it says when there are unsaved changes and when the page was saved.'
      ],
      tips: ['If a save fails, your text stays in the editor and Pecie says why. Nothing is lost.']
    },
    focusModes: {
      title: 'Focus mode and typewriter mode',
      summary: 'Two ways to keep your attention on the text.',
      steps: [
        'Choose {ui.focusMode} in the status bar: the side panels disappear and the text is centred. Press Escape to leave.',
        'Choose {ui.typewriterMode}: the line you are writing stays near the middle of the screen.'
      ],
      tips: ['You can use both modes at the same time.']
    },
    wordGoal: {
      title: 'Word count and goals',
      summary:
        'The status bar counts the words of the page. You can give each page a goal and follow your progress.',
      steps: [
        'Choose {ui.setWordGoal} in the status bar.',
        'Type the number of words you aim for and save the goal.',
        'The status bar shows how far you are; you can change or clear the goal at any time.'
      ],
      tips: ['The context panel also shows the words written in the current session.']
    },
    fonts: {
      title: 'Fonts',
      summary:
        'One font is used for the whole interface and as the default font of your documents. Parts of a page can use another font, as in a word processor.',
      steps: [
        'Open {ui.settings} and choose {ui.fontPickerChange} under {ui.fontPreference}. Search or browse the fonts by kind and confirm.',
        'To change the font of a passage, select it and choose a font from {ui.markdownFont} in the formatting bar.',
        'Choose {ui.markdownFontDefault} to give the passage the default font again.'
      ],
      tips: [
        'All fonts are included in Pecie and PDF exports embed them, so the PDF looks the same on every computer.',
        'DOCX, ODT and HTML exports keep the text but not the font of single passages.'
      ]
    },
    images: {
      title: 'Images',
      summary: 'Images are copied into the project, so they travel with it.',
      steps: [
        'Choose {ui.markdownImage} in the formatting bar and pick a PNG, JPG, WebP or GIF file.',
        'Write the {ui.imageDialogAltText}: it describes the image to people who cannot see it.',
        'Choose {ui.imageDialogConfirm}. The image appears in the preview and in exports.'
      ],
      tips: [
        'If a page uses images from folders outside the project, Pecie offers {ui.externalImagesAction} so the project stays complete.',
        'The same image inserted twice is stored only once.'
      ]
    },
    visualBlocks: {
      title: 'Diagrams, mind maps and charts',
      summary:
        'Pecie draws diagrams, mind maps and charts from a short text description kept in the page.',
      steps: [
        'Choose {ui.visualBlocksMermaid}, {ui.visualBlocksMarkmap} or {ui.visualBlocksChart} in the formatting bar.',
        'Edit the example that Pecie inserts: names, steps, values.',
        'Open the preview to see the drawing. Exports include it as an image.'
      ],
      tips: ['Captions under diagrams follow the project language in previews and exports.']
    },
    pageLinks: {
      title: 'Links between pages',
      summary: 'Write the title of another page between double square brackets to link to it.',
      steps: [
        'Type [[Page title]] in the text. To show other words, write [[Page title|shown text]].',
        'In the preview, choose the link to open that page, by mouse or keyboard.',
        'Open the context panel: {ui.backlinksTitle} lists the pages and notes that link to the page you are reading.'
      ],
      tips: [
        'A link to a page that does not exist is marked as missing: create a page with that title to complete it.',
        'Before you delete a page, Pecie tells you how many links to it will stop working.'
      ]
    },
    pageOutline: {
      title: 'Page outline',
      summary: 'The headings of the page form an outline you can use to move around long texts.',
      steps: [
        'Write headings with #, ## and so on.',
        'Open {ui.documentOutline} in the context panel.',
        'Choose a heading to jump to it, in the editor or in the preview.'
      ],
      tips: []
    },
    pageMarkers: {
      title: 'Page ends',
      summary: 'For paged formats such as PDF, Pecie can show where each page will probably end.',
      steps: [
        'Choose {ui.showPageMarkers} in the status bar.',
        'Read the markers in the preview: they estimate where pages break.'
      ],
      tips: [
        'The marks are an estimate: the final layout depends on the export. Formats without fixed pages, such as EPUB, have none.'
      ]
    },
    structure: {
      title: 'The structure of the project',
      summary:
        'The structure on the left holds pages and folders in reading order. Folders group pages; pages hold the text.',
      steps: [
        'Choose {ui.newNode}, pick a page or a folder, give it a title and choose where it goes.',
        'A new page can start empty, from a model (chapter, notes, scene) or as a copy of another page ({ui.newNodeContentSourceDuplicate}).',
        'Drag pages and folders to reorder them, or to move them into another folder.',
        'Use {ui.binderMoveInto} and {ui.binderMoveOut} to change folder without dragging, and {ui.deleteNode} to delete after confirmation.'
      ],
      tips: [
        'Deleting a folder deletes the pages inside it too. Pecie shows how many before you confirm.'
      ]
    },
    structureKeyboard: {
      title: 'The structure from the keyboard',
      summary: 'Everything in the structure works without a mouse.',
      steps: [
        'Up and Down arrows move between items; Home and End go to the first and last.',
        'Right arrow opens a folder, Left arrow closes it or goes to the folder above.',
        'Enter opens the selected page in the editor.',
        'Alt with the arrows moves the item: up, down, into the folder above or out of its folder. Delete deletes it after confirmation.'
      ],
      tips: []
    },
    pageDetails: {
      title: 'Page details',
      summary: 'Each page can have a status, tags, a short summary and a choice about export.',
      steps: [
        'Open {ui.pageDetailsTitle} in the context panel.',
        'Choose the status: Draft, In progress, Needs review or Final.',
        'Add {ui.pageDetailsTags}, separated by commas, and write a {ui.pageDetailsSummary}.',
        'Clear {ui.pageDetailsIncludeInExport} for pages that must stay out of the finished document.'
      ],
      tips: ['The outliner, the corkboard and search use these details.']
    },
    writingHub: {
      title: 'Writing hub and notes',
      summary:
        'The writing hub collects notes, scratchpad items, sources and attachments. They support your work and are not exported.',
      steps: [
        'Open the writing hub folder in the structure and add notes like any other page.',
        'To use a note in a page, drag it from the structure into the editor: its text is added where you drop it.',
        'Keep files and documents in the project with {ui.importAttachment}.'
      ],
      tips: []
    },
    outliner: {
      title: 'Outliner',
      summary: 'A table of all pages with their status, tags, last change and export choice.',
      steps: [
        'Choose {ui.workspaceViewOutliner} among the views.',
        'Read the project at a glance and spot pages that need work.',
        'Choose a title to select the page; choose it again to open it in the editor.'
      ],
      tips: []
    },
    corkboard: {
      title: 'Corkboard',
      summary: 'Every page as a card with its summary, like index cards pinned on a board.',
      steps: [
        'Choose {ui.workspaceViewCorkboard} among the views.',
        'Read the summaries to check the flow of the work.',
        'Choose a card to select the page; choose it again to open it.'
      ],
      tips: ['A card without a summary points you to page details, where you can write one.']
    },
    scrivenings: {
      title: 'Scrivenings',
      summary: 'Read and edit several pages one after the other, as a single text.',
      steps: [
        'Choose {ui.workspaceViewScrivenings} among the views.',
        'Pick the pages: {ui.scriveningsSelectAll}, {ui.scriveningsUseBinderSelection}, or tick them one by one.',
        'Edit any page directly: each one is saved in its own file, by itself or with Ctrl+S.',
        'Choose {ui.scriveningsOpenInEditor} to continue on one page with all the editor tools.'
      ],
      tips: []
    },
    search: {
      title: 'Search, filters and saved searches',
      summary:
        'Search finds words in titles, pages, notes, attachment names and the text of reference documents.',
      steps: [
        'Choose {ui.globalSearchTitle} in the structure panel and type what you are looking for.',
        'Narrow the results with {ui.searchFiltersLegend}: tag, status, type, date of change, or changes after a milestone.',
        'Choose {ui.savedSearchSave} to keep a search you use often; it is stored in the project.'
      ],
      tips: ['Choose a result to open the page or the document where it was found.']
    },
    researchView: {
      title: 'Research view',
      summary:
        'A space for research notes and PDFs, linked to the manuscript but kept out of exports.',
      steps: [
        'Choose {ui.workspaceViewResearch} among the views.',
        'Create a note with {ui.researchCreateNoteAction} and choose its kind: idea, methodological, discarded or supervision.',
        'Add PDFs with {ui.researchImportPdfAction} and read them side by side with your notes.',
        'Link a note to a PDF or to a page, and say how: it supports, contradicts or expands it.'
      ],
      tips: ['Links to pages appear in the context panel of that page.']
    },
    referenceDocuments: {
      title: 'Reference documents',
      summary:
        'Keep PDFs, e-books, spreadsheets, slides and text documents in the project and read them next to your page.',
      steps: [
        'In the context panel choose {ui.importAttachment}, or drop the files there.',
        'Choose a document: it opens beside the editor. PDFs have page navigation and zoom, e-books have chapters, spreadsheets have sheets.',
        'Choose {ui.referenceOpenExternal} for formats that cannot be shown inside Pecie.'
      ],
      tips: ['Each file can be up to 500 MB. Search also finds words inside these documents.']
    },
    citations: {
      title: 'Citations and bibliography',
      summary:
        'Cite your sources with keys from a bibliography file; exports turn them into citations and a bibliography in the chosen style.',
      steps: [
        'Keep your sources in the project, in citations/references.bib (BibTeX) or in a CSL JSON file.',
        'Choose {ui.markdownCitation} in the formatting bar, or type @: Pecie suggests the matching keys.',
        'In the context panel, {ui.citationProfilesTitle} sets the project citation style and lists problems to fix before export.'
      ],
      tips: ['The bibliography heading follows the project language.']
    },
    timeline: {
      title: 'Timeline and milestones',
      summary:
        'The timeline lists the versions of the project: checkpoints recorded when you save by hand, milestones you name, and restores.',
      steps: [
        'Choose {ui.workspaceViewTimeline} among the views.',
        'Choose {ui.timelineCreateMilestone}, give it a clear name and, if you like, a note: for example “Draft sent to the supervisor”.',
        'If an event is marked as inconsistent, choose {ui.timelineRepair}.'
      ],
      tips: ['A milestone needs at least one change since the previous one.']
    },
    compareRestore: {
      title: 'Compare and restore versions',
      summary:
        'Compare a page with an earlier version and bring back the whole page or only a passage.',
      steps: [
        'Choose {ui.comparePreviousVersion}, from the timeline or from the context panel.',
        'Read the differences between the earlier and the current version.',
        'Choose {ui.restoreThisVersion} to bring back the whole page, or select a passage and choose {ui.restoreSelectedText}.'
      ],
      tips: ['Restoring never erases history: the current version stays in the timeline.']
    },
    expertTools: {
      title: 'Expert tools',
      summary:
        'For advanced users: the technical history of the project, markers on versions, a guided reset of the whole project and the application logs.',
      steps: [
        'Enable {ui.expertModeTitle} in {ui.settings}.',
        'In the project open {ui.moreActions} and choose {ui.expertToolsTitle}.',
        'Use the tabs {ui.expertTabHistory}, {ui.expertTabTags}, {ui.expertTabReset} and {ui.expertTabLogs}.'
      ],
      tips: [
        'The guided reset shows every file that changes and asks you to type the project title. Work not yet recorded is kept in a checkpoint first.'
      ]
    },
    export: {
      title: 'Export',
      summary:
        'Pecie exports to PDF, DOCX, ODT, RTF, EPUB, LaTeX, JATS XML, TEI XML, Markdown and plain text.',
      steps: [
        'Choose {ui.export} in the header.',
        'Choose the {ui.format} and the {ui.scope}: {ui.currentDocument} or {ui.wholeProject}.',
        'Check the {ui.exportProfile} and the {ui.outputPath}, which Pecie suggests from the title.',
        'Choose {ui.startExport}.'
      ],
      tips: [
        'Pages whose details exclude them from export are left out.',
        'If something is missing, the message says what and how to fix it.'
      ]
    },
    exportPreview: {
      title: 'Preview before exporting',
      summary: 'See the result before the file is written.',
      steps: [
        'In the export window, enable {ui.exportPreviewBeforeSave}.',
        'Start the export: the preview opens first, page by page.',
        'Choose {ui.exportPreviewConfirm} to write the file, or {ui.exportPreviewModify} to go back and change something.'
      ],
      tips: [
        'The choice is remembered for each export profile. The lightest preview mode turns the full preview off.'
      ]
    },
    exportComponents: {
      title: 'Export components',
      summary:
        'The engines that produce the files are included in Pecie. Some optional profiles need extra components installed on the computer.',
      steps: [
        'Open {ui.settings} and choose {ui.exportRuntimeSettingsTitle}.',
        'Read which components are included and which ones are missing.',
        'After installing a component, choose {ui.exportRuntimeRefresh}.'
      ],
      tips: ['Pecie never downloads anything in the background.']
    },
    share: {
      title: 'Share a project safely',
      summary:
        'Create a package of the project to give to someone else, and import packages you receive.',
      steps: [
        'Choose {ui.shareTitle} in the header.',
        'Choose what to include: only the current version, or also timeline information, the full history or selected milestones.',
        'Choose {ui.sharePreviewAction} to see what goes in and what stays out, then {ui.shareCreateAction}.',
        'To open a package, choose {ui.shareImportAction}, pick the .pe-share file and the import mode.'
      ],
      tips: [
        'A package with history can make text you deleted in the past recoverable. The privacy review warns you before you create it.'
      ]
    },
    settingsGeneral: {
      title: 'Workspace, author and language',
      summary:
        '{ui.settings} holds your preferences. Open it from the start screen, or from {ui.moreActions} inside a project.',
      steps: [
        'Change the {ui.workspaceLabel} where new projects are created.',
        'Update your author profile.',
        'Choose the {ui.uiLanguage}: Italian, English, German, Spanish, French, Dutch, Polish or Portuguese.',
        'Choose {ui.save} to keep the changes, or {ui.cancel} to discard them.'
      ],
      tips: []
    },
    appearance: {
      title: 'Theme, zoom and font',
      summary: 'Adjust how Pecie looks: light or dark, size and font.',
      steps: [
        'Choose the {ui.theme}: light, dark or the same as your system.',
        'Choose the {ui.uiZoom} to make everything larger or smaller.',
        'Choose the {ui.fontPreference}; fonts designed for legibility are grouped together.'
      ],
      tips: [
        'Changes show immediately while you choose; {ui.cancel} brings back the previous look.'
      ]
    },
    previewModes: {
      title: 'Preview modes',
      summary: 'Choose how much work the preview does, to suit your computer.',
      steps: [
        'Open {ui.settings} and choose {ui.previewSettingsTitle}.',
        'Choose a {ui.previewModeLabel}: the lightest for older computers, the full one for the most accurate previews.'
      ],
      tips: [
        'The lightest mode keeps page-end markers but turns off some previews, including the full export preview.'
      ]
    },
    privacyData: {
      title: 'Data and privacy',
      summary: 'See what Pecie keeps on your computer and clean up what is not needed.',
      steps: [
        'Open {ui.settings} and choose {ui.privacyDashboardTitle}.',
        'Read the list: each item says whether it may contain sensitive data and whether it can be deleted.',
        'Run a cleanup, such as clearing logs or caches. Pecie asks for confirmation first.',
        'Before uninstalling Pecie, {ui.prepareUninstall} removes its settings, author profile and logs.'
      ],
      tips: ['Cleanups never touch the text of your projects.']
    },
    plugins: {
      title: 'Plugins',
      summary:
        'Plugins add functions to Pecie. They run in isolation and get only the permissions they declare.',
      steps: [
        'Open {ui.settings} and choose {ui.pluginManagerTitle}.',
        'Choose {ui.pluginPackInstall} and open a .pe-plugin file. Before installing it, Pecie shows who made it, what it can change and when it runs.',
        'Read each plugin’s permissions, then turn it on or off.'
      ],
      tips: [
        'A plugin with a problem is listed with the reason and is not loaded.',
        'After an update, the previous version is kept: one button brings it back.',
        'If the files of an installed plugin change, Pecie stops running it until you install it again.'
      ]
    },
    aiAssistants: {
      title: 'AI assistants',
      summary:
        'An assistant such as Claude or Codex can work on a project through MCP, if you want it to. Everything is off until you turn a project on.',
      steps: [
        'Open {ui.settings} and choose {ui.assistantsTitle}.',
        'Next to the project, choose {ui.assistantsRead} or {ui.assistantsWrite}.',
        'Under {ui.assistantsConnect}, pick your assistant and copy the text. For Claude Code run it in a terminal; for the others add it to their configuration file and restart them.',
        'Ask the assistant something about the project, for example which pages still need a review.'
      ],
      tips: [
        'Everything happens on this computer: Pecie opens no connection. The assistant starts Pecie’s server, even when Pecie is closed. What the assistant reads is sent to the company that runs it.',
        'With {ui.assistantsWrite} it can add pages, change their text and details, create milestones and export with the profiles of the project. It cannot delete or move anything, or replace an exported file.',
        'The {ui.timelineTitle} keeps a version from before its first change and one after each change to a text, so you can compare them and go back.',
        'If it changes the page you are writing, your text stays; its version is in the {ui.timelineTitle}.',
        'Choose {ui.assistantsOff} and the assistant loses access at once.'
      ]
    },
    templatePacks: {
      title: 'Template packs',
      summary:
        'Template packs bring ready-made export profiles, with the templates and styles they use. They come as .pe-template files.',
      steps: [
        'Open {ui.settings} and choose {ui.templatePacksTitle}.',
        'Choose {ui.templatePacksInstall} and select the .pe-template file. Pecie checks every file of the pack before installing it.',
        'If the pack brings project structures, you find them among the {ui.template} cards when you create a project. The new project already has the pack’s profiles and text styles.',
        'With a project open, choose {ui.templatePacksAddToProject}: the pack’s profiles are copied into the project and appear in {ui.export}.',
        'If the pack brings text styles, put the cursor in a paragraph or select some words, and choose a style from {ui.markdownStyle} in the formatting bar. {ui.markdownStyleNone} takes it away. The styles also reach your Word, LibreOffice, PDF, web and e-book exports.',
        'After an update, the button with the previous version number brings it back; {ui.templatePacksRemove} takes the pack out of Pecie.',
        'To check who a pack comes from, choose {ui.publisherKeysAdd} under {ui.publisherKeysTitle}, pick the key file you received from the publisher and compare the code it shows with the publisher’s own.',
        'If an organization manages this computer, its rules appear here: which packs and plugins are allowed, and which publishers are trusted for everyone.'
      ],
      tips: [
        'A pack can bring the page, headers and styles of PDF, DOCX and ODT files, and a template for plain text too.',
        'A pack can also lay out the PDF page by page: cover, contents, running heads, chapter openings and QR codes, filled in with the project’s details.',
        'A pack with missing, changed or unsafe files is refused, and what is already installed stays as it was.'
      ]
    },
    expertMode: {
      title: 'Expert mode',
      summary:
        'Expert mode unlocks the advanced tools. It is off by default and can be turned off again at any time.',
      steps: [
        'Open {ui.settings} and choose {ui.expertModeTitle}.',
        'Choose {ui.expertModeToggle} and save.'
      ],
      tips: ['Each tool shows its risk level, and sensitive actions always ask for confirmation.']
    },
    helpAndSupport: {
      title: 'Help, reporting problems and support',
      summary: 'This guide, the guided tours, problem reports and the project behind Pecie.',
      steps: [
        'Open {ui.guideCenterTitle} at any time: it has this manual, guided tours, the Markdown guide and the shortcuts.',
        'To report a problem, open {ui.settings} and choose {ui.sendBugReport}: your mail app opens with the log attached when possible.',
        '{ui.info} shows the version of Pecie.'
      ],
      tips: [
        'Pecie is free. Once a month a short invitation asks whether you want to support it; you can always close it.'
      ]
    }
  },
  markdown: {
    intro: [
      'Pages in Pecie are plain text written in Markdown: a few marks such as # or ** say what is a heading, what is bold, what is a list. You can type the marks yourself or let the formatting bar write them.',
      'Each example shows what you type on the left and the result on the right. Select an example to copy it.'
    ],
    sections: [
      {
        title: 'Basic syntax',
        intro: 'These marks work everywhere: in the preview and in every export format.',
        items: [
          {
            title: 'Headings',
            description:
              'One to six # followed by a space. Headings build the outline of the page and the table of contents of exports.',
            snippet: '# Chapter title\n## Section\n### Subsection'
          },
          {
            title: 'Paragraphs and line breaks',
            description:
              'Leave an empty line between paragraphs. A single line break stays inside the same paragraph.',
            snippet: 'First paragraph, on one line.\n\nSecond paragraph,\nwhich continues here.'
          },
          {
            title: 'Bold and italic',
            description:
              'Two asterisks for bold, one underscore or asterisk for italic. They can be combined.',
            snippet: '**bold text**\n_italic text_\n**_bold and italic_**'
          },
          {
            title: 'Lists',
            description:
              'A dash and a space start a bullet; a number and a full stop start a numbered list. Indent by four spaces to nest.',
            snippet: '- First point\n- Second point\n    - Detail\n\n1. First step\n2. Second step'
          },
          {
            title: 'Quotes',
            description: 'Start the line with > to set a passage apart as a quotation.',
            snippet: '> Writing is rewriting.'
          },
          {
            title: 'Links',
            description:
              'The words to show between square brackets, the address between round brackets.',
            snippet: '[Project website](https://example.com)\n<https://example.com>'
          },
          {
            title: 'Images',
            description:
              'Like a link with ! in front. The words in brackets describe the image to people who cannot see it. The formatting bar copies the image into the project for you.',
            snippet: '![Cover of the first edition](assets/images/cover.png)',
            rendered: false
          },
          {
            title: 'Separator',
            description:
              'Three dashes on their own line draw a line between two parts of the text.',
            snippet: 'End of the first part.\n\n---\n\nStart of the second part.'
          }
        ]
      },
      {
        title: 'Extended syntax',
        intro:
          'Widely used and supported by Pecie’s exports. A few marks depend on the final format: check the export preview.',
        items: [
          {
            title: 'Footnotes',
            description:
              'A marker in the text and the note below, after an empty line. Exports number the notes for you.',
            snippet: 'As shown in the archive[^1].\n\n[^1]: Municipal archive, folder 12.'
          },
          {
            title: 'Tables',
            description:
              'Cells separated by |, and a line of dashes under the header. Colons set the alignment. The formatting bar builds the table for you.',
            snippet:
              '| Chapter | Words | Status |\n| :--- | ---: | :---: |\n| One | 3200 | Final |\n| Two | 1850 | Draft |'
          },
          {
            title: 'Checklists',
            description:
              'A list with [ ] or [x] at the start of each item. Useful for revisions and to-do lists.',
            snippet: '- [x] Draft finished\n- [ ] Check quotations\n- [ ] Read it aloud'
          },
          {
            title: 'Strikethrough, highlight and underline',
            description:
              'Two tildes strike text through, two equals signs highlight it. Underline has no Markdown mark: Pecie writes it as <u>.',
            snippet: '~~removed text~~\n==highlighted text==\n<u>underlined text</u>',
            rendered: false
          },
          {
            title: 'Superscript and subscript',
            description: 'Between carets for superscript, between single tildes for subscript.',
            snippet: 'E = mc^2^\nH~2~O',
            rendered: false
          },
          {
            title: 'Code',
            description:
              'Backticks for a short piece of code inside a sentence; three backticks on their own lines for a block. Add the language after the opening backticks.',
            snippet: 'Run `npm install` first.\n\n```json\n{ "title": "My book" }\n```'
          },
          {
            title: 'Showing a mark as it is',
            description: 'Put a backslash before a mark to show it instead of formatting with it.',
            snippet: '\\*not italic\\*\n\\# not a heading'
          }
        ]
      },
      {
        title: 'Only in Pecie',
        intro: 'Marks Pecie adds to Markdown for links, citations, fonts and drawings.',
        items: [
          {
            title: 'Links between pages',
            description:
              'The title of another page of the project between double square brackets. After a | you can write other words to show.',
            snippet: 'See [[Chapter 2]] and [[Notes on sources|my notes]].',
            rendered: false
          },
          {
            title: 'Citations',
            description:
              '@ followed by the key of a source in your bibliography, between square brackets. Exports write the citation in the chosen style.',
            snippet: 'This is well known [@smith2020, p. 12].',
            rendered: false
          },
          {
            title: 'Font of a passage',
            description:
              'The formatting bar writes this mark when you choose a font for selected words. Exports to PDF keep the font.',
            snippet: '[a different voice]{.font-lora}'
          },
          {
            title: 'Diagrams',
            description:
              'A code block marked mermaid becomes a diagram in the preview and in exports. The formatting bar inserts a ready example.',
            snippet: '```mermaid\nflowchart LR\n  Idea --> Draft --> Revision\n```',
            rendered: false
          }
        ]
      }
    ],
    notes: [
      'Headings, lists, links, quotes, footnotes, tables and code blocks look right in every export format.',
      'Highlight, superscript, subscript and checklists depend on the format: check the export preview before the final export.'
    ]
  },
  shortcuts: {
    note: 'On macOS, use Cmd where this list says Ctrl.',
    editingTitle: 'Writing and formatting',
    structureTitle: 'Structure and navigation',
    labels: {
      save: 'Save and record a checkpoint',
      heading: 'Heading',
      bold: 'Bold',
      italic: 'Italic',
      underline: 'Underline',
      strikethrough: 'Strikethrough',
      bullets: 'Bulleted list',
      numbered: 'Numbered list',
      checklist: 'Checklist',
      quote: 'Quote',
      link: 'Link',
      image: 'Insert image',
      citation: 'Citation',
      footnote: 'Footnote',
      inlineCode: 'Inline code',
      codeBlock: 'Code block',
      highlight: 'Highlight',
      superscript: 'Superscript',
      subscript: 'Subscript',
      table: 'Insert table',
      structureMove: 'Previous or next item in the structure',
      structureFirstLast: 'First or last item',
      structureOpenClose: 'Open or close a folder',
      structureOpenPage: 'Open the selected page',
      structureReorder: 'Move the selected item',
      structureDelete: 'Delete the selected item',
      leaveFocus: 'Leave focus mode, close a window'
    },
    keyNames: {
      Ctrl: 'Ctrl',
      Shift: 'Shift',
      Alt: 'Alt',
      Home: 'Home',
      End: 'End',
      Enter: 'Enter',
      Delete: 'Delete',
      Escape: 'Esc'
    }
  }
}
