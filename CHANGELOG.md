# Changelog

All notable changes to Pecie are documented in this file, following
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.2.24] - 2026-12-30

### Added
- AI assistants on your computer, such as Claude or Codex, can work on a project through the Model Context Protocol. Settings > AI assistants gives each project no access, read access, or read and write access, and the text to copy into the assistant. Everything is off until you turn it on.
- With read access an assistant lists, reads and searches pages, and sees notes, references, milestones and word counts. With write access it also adds pages, changes their text and details, creates milestones and exports. It never deletes or moves anything, and the Timeline keeps the text from before its changes.
- An open project follows an assistant's changes at once, and text you are writing is never replaced.
- Organizations can keep AI assistants out of the computers they manage.

### Changed
- The name of the macOS download says its version and the type of Mac it runs on, like the other downloads: `arm64` is for Macs with Apple silicon. Before, it was always `pecie.dmg`.
- The Linux packages follow the current rules of Debian, Ubuntu, Fedora and Red Hat: every system library Pecie needs is declared, the whole license is included, and software centers show a description and icon.
- The AppImage starts without FUSE 2, which recent distributions no longer install.

### Fixed
- The window opens even when the screen is locked or draws nothing while Pecie starts. Before, only the start-up picture could stay on the screen.
- A page keeps its own title and text when you open another one while it is being saved. Before, it could be replaced by the text of the new page.
- Undo stays in its own page. Before, Ctrl+Z after you opened another page could put the text of the previous one in its place, and save it.
- A page opens from its beginning. Before, a long one opened at the height where you had left the page before it, and its page-end marks could be missing until the next save.
- A note dropped on the page you have open stays in it, together with the words you type meanwhile, also when you go to another view at once. Before, the next words you typed put the page back as it was and the note was in neither place, and a note dropped in the text could take away the last words typed.
- Words typed just before you go to another view or to another project are saved first. If they cannot be saved, Pecie stays where it is and says so; leaving again within ten seconds tries once more, and goes in any case. Before, they could be missing from the Scrivenings view, and a save that failed after you had left was not reported.
- The cursor stays where you are writing when a note reaches the page or an assistant changes its details. Before, it jumped to the end of the text.
- Words typed while the images of other folders are brought into the project are kept. Before, the last ones could be lost.
- The button that copies an example from the guide is named in your language.
- The search finds words inside attached PDF files. Before, their text was never read.
- Word counts in the page lists no longer include the marks that give a passage its font, and are written the same way everywhere, with the numbers of your language.
- A source opened beside the page can always be closed. Before, a long file name pushed the close button out of sight.
- In a narrow window one side panel opens at a time, and it no longer covers a source opened beside the page.
- The fields of the window that adds a page, and those of the tags, no longer overlap when a name is long.
- With a source open beside them, the writing tools and the Research, Timeline and Scrivenings views fit the narrower column. Before, buttons, titles and counts could lie over each other.
- The buttons that move a page in the closed binder, and the names above the page title, are easier to click.
- In the preview the frame and the caption of a diagram, and in the Timeline the line under a title, have their lighter color again.
- In a small window the first tour stays in sight while the page scrolls to the next step.
- In German, Spanish, French and Portuguese the first tour explains the field it points at. Before, three of its four steps spoke of something else.
- Search results no longer spread out inside their column.
- The Timeline, the logs and the version history can be scrolled with the keyboard.

## [0.2.23] - 2026-12-21

### Fixed
- Letters are spaced correctly in PDF exports. Before, bold text in many of the included fonts was too tight, and a few fonts were slightly off in normal text too.
- PDF themes that name an included font with the short `font` form print in that font.
- In LaTeX exports, a paragraph style with a background keeps it. Before, light text on a dark background became invisible. Words with a background are printed in the color of the text around them.
- Titles and names with characters such as `<` or `*` appear in the first pages of a project, and in new pages, as you typed them.
- The preview shown when you add a page is in the language of the project, and matches the page that is created. Before, it was always in Italian.
- On Windows and macOS, PDF exports that do not use LaTeX work without installing anything. Before, the PDF engine they need was missing from the Windows and macOS packages, and these exports failed.

## [0.2.22] - 2026-12-21

### Added
- Organizations can set rules for the computers they manage: allow only template packs and plugins from trusted publishers, turn plugins off, and choose the trusted publishers for everyone. Settings shows the rules and who set them. The README explains the file to write.

### Changed
- Web page, LaTeX, JATS and TEI exports are complete documents, with the title, the authors and the language of the project. Before, they held only the text. Profiles with a template of their own still use only that.

### Fixed
- Text typed just before opening another page, changing view, leaving the project or closing the window is no longer lost.
- Exports, shared packages and milestones include the last words typed.
- If the latest changes cannot be saved, for example because the disk is no longer there, Pecie says so before closing.
- Word counts updated while writing no longer include the marks that give a passage its font.

## [0.2.21] - 2026-12-21

### Added
- Template packs can bring project structures, such as a newsletter or a catalogue. They appear among the templates when you create a project, with the pack and the publisher they come from.
- A project made from a pack's structure starts with its folders and first pages, in the language of the project when the pack has it, and already has the pack's export profiles and text styles.

## [0.2.20] - 2026-12-21

### Added
- Template packs can bring text styles, such as a scene heading or a pull quote. Choose them from the formatting bar of the editor, for whole paragraphs or for a few words, and see them in the preview.
- Text styles reach your exports: as real styles in Word and LibreOffice, and with their look in PDF, web pages, e-books, RTF and LaTeX. A pack's own Word or LibreOffice document decides the look when it has a style with the same name.
- Packs can say which kinds of document they are made for. Settings lists the ones that suit the open project first.
- Page themes of a pack can adapt to the kind of document.

### Fixed
- RTF exports open as formatted text. Before, word processors showed a page of codes.
- Plain text exports and word counts no longer include the marks that give a passage its font.

## [0.2.19] - 2026-12-21

### Added
- Plugins can be installed from a `.pe-plugin` file, in Settings. Before anything is installed, Pecie shows who made the plugin, whether it can change your documents, when it runs and what it is given.
- Signed plugins: the keys of the publishers you trust also vouch for their plugins. A plugin changed after signing is refused, and only the same publisher can update a verified one.
- Updating a plugin keeps the previous version, and one button brings it back. A plugin can be removed at any time.
- Pecie checks an installed plugin every time before running it, and stops running it if its files have changed or if it is not made for this version of Pecie. Plugins added by hand work as before.

### Changed
- Exporting to a path outside the project folder for exports is explained in plain words, in the language of the interface.

### Fixed
- Titles, subtitles and names with characters such as `<`, `*` or `&` are printed in exports as you typed them. Before, words in angle brackets could disappear and make an EPUB unreadable.
- In windows that ask for confirmation inside Settings, the focus starts on Cancel.

## [0.2.18] - 2026-12-21

### Fixed
- The Secure sharing, Archive and clean up projects and Expert tools windows have a Close button.
- The export profiles and the citation profile that Pecie creates are named in the language of the interface, in existing projects too. Profiles you renamed keep your name.
- The messages shown after an export, and those about an error in a template, follow the language of the interface.
- In German, the thesis template is called “Abschlussarbeit”.

## [0.2.17] - 2026-12-21

### Added
- Template packs can lay out the PDF page by page: cover, title page, contents, left and right pages, chapter openings, bibliography, appendices and a closing page, each with its own size, margins, texts, images, lines and page numbers. Fields such as title, author and date are filled in from the project, and QR codes can carry them too.
- A pack can choose among its pages by type of document, by position in the document or by whether the project has a certain field.
- Signed template packs: in Settings you can add the keys of the publishers you trust. Pecie then shows which packs really come from them, refuses packs changed after signing, and lets only the same publisher update a verified pack.
- Pack authors can print a sample text with a pack from the command line, without installing the pack or opening a window: `pecie --pack-preview=<pack> --preview-source=<markdown> --preview-output=<pdf>`.

### Fixed
- The Export window has a Close button, and Escape closes it again after an export.

## [0.2.16] - 2026-12-21

### Added
- Template packs now reach DOCX and ODT files: a pack can bring a document whose page, headers, footers and styles the export takes. A damaged document is reported before exporting.
- Export profiles for plain text can use a template, in the preview as well as in the file. Profiles without one write plain text as before.
- Templates can print the project's subtitle, institution and type of document, and the export date written in the language of the project.

## [0.2.15] - 2026-12-20

### Added
- Template packs: in Settings you can install `.pe-template` files that bring ready-made export profiles, with the templates and styles they use. With a project open, one button adds a pack's profiles to the project, where they appear in Export.
- Every pack is checked before it is installed. A pack with missing, changed or unsafe files, or made for another version of Pecie, is refused with a plain explanation, and what is already installed stays as it was.
- Updating a pack keeps the previous version, and one button brings it back. A pack can be removed at any time.

## [0.2.14] - 2026-12-20

### Added
- A complete user manual inside the Guide Center, in all eight languages: every function of Pecie, chapter by chapter, with what it is for, the steps to use it and what is useful to know. A search field finds a topic by its words, and the names of buttons and menus match the interface language.
- The formatting shortcuts shown in the formatting bar now work in the editor, such as Ctrl+B for bold, Ctrl+K for a link and Ctrl+Alt+T for a table (Cmd on macOS).

### Changed
- The Markdown guide is available in every language and covers the marks Pecie adds, such as links between pages, citations, fonts of a passage and diagrams. Its examples are drawn the way the editor preview draws them.
- The Shortcuts section lists every editor and structure shortcut with key names as printed on keyboards in each language, such as Strg in German.
- From inside a project, the Guide Center opens on the manual.
- Several labels read more naturally, such as the Italian word goal and focus mode, the German theme setting and the bug report button in German, French and Portuguese, and accents missing from a few Spanish, Portuguese, French and German messages are restored.

## [0.2.13] - 2026-12-20

### Added
- Pecie is now available in Dutch and Polish, so the interface speaks eight languages: Italian, English, German, Spanish, French, Dutch, Polish and Portuguese.
- New projects are written in the project language: page titles, project sheets, title pages and starter sections of every template come in any of the eight languages, and so do pages added later.
- On first start Pecie follows the language of your system when it is one of the eight.

### Changed
- Every text of the interface is translated in full in each language, including the parts that used to appear in English.
- Each language keeps one tone of voice and the same terms on every screen.
- The Italian interface now uses Italian names throughout, such as Linea del tempo, Traguardo, Scaletta, Bacheca and Testo continuo.
- Corkboard cards without a summary point to Page details, where the summary is written.
- Counts read naturally in each language, such as "1 result" and "3 results".
- The loading screen and the file filter of the project picker follow the interface language.

## [0.2.12] - 2026-12-20

### Added
- Links between pages work in the preview: choosing `[[Page title]]` opens that page, by mouse or keyboard, and a link to a page that does not exist is marked as missing.
- Fourteen more bundled typefaces: Atkinson Hyperlegible Next, Figtree, Fira Code, Inconsolata, Karla, Montserrat, Nunito, Outfit, Raleway, Red Hat Mono, Roboto, Roboto Mono, Rubik and Ubuntu.
- PDF exports embed the typefaces they use from the fonts bundled with Pecie, so a PDF looks the same on every computer. Code blocks use IBM Plex Mono in new projects.
- Parts of a document can have their own font, as in a word processor: select the words or paragraphs and choose a font from the formatting bar. The preview and PDF exports show it; choosing Default font removes it.

### Changed
- The font chosen in Settings now applies to the whole app, from menus and panels to dialogs, and is the default font of your documents. New installations start with IBM Plex Sans.
- Exports other than Markdown turn `[[Page title|text]]` links into plain text.
- Captions of diagrams, mind maps and charts in exports and previews follow the project's language.
- Error messages from saving, exporting, milestones, tags and the other project actions are shown in the interface language, with the reason in plain words.

### Fixed
- When a milestone cannot be created, Pecie now says why instead of doing nothing, and keeps the label you typed.
- Accessibility fixes in the Timeline, Research and Guide views.

## [0.2.11] - 2026-12-19

### Added
- Pages can link to each other with `[[Page title]]` (or `[[Page title|shown text]]`). The Project status panel lists the pages and notes that link to the open page, and opens them with one click.
- A Page details section in the Project status panel sets the page's status, tags, summary and whether it goes into exports. Outliner, Corkboard and search use these details.
- Global search can filter by tag, status, type of page, date of last change and milestone. A search with its filters can be saved under a name and run again with one click.
- A page outline in the Project status panel lists the headings of the open page; choosing one moves the editor to it.
- Scrivenings now edits several pages as one text. Each page is saved to its own file, automatically, when you leave it, or with Ctrl+S. You choose which pages to include, and each page can be opened in the editor.
- The recent projects list shows each project's title and when it was last opened, marks folders that no longer exist, and lets you remove a project from the list.
- When a project cannot be opened because its files are damaged, Pecie lists what is wrong and offers to rebuild its texts as a new project next to the old one, which is left untouched.
- When a project shows images from folders outside it, a notice offers to copy them into the project and update the links, so the images move with the project.
- Expert mode now has its own tools, from the More actions menu: the project's local history with branch and tags, explicit tags on any version, a guided reset that brings the whole project back to an earlier version without erasing anything, and a viewer for the application logs.
- In the Outliner and on the Corkboard, choosing a page selects it and choosing it again opens it in the editor, by mouse or keyboard.

### Changed
- Deleting a page, a folder or a whole project now asks for confirmation first, and warns when other pages link to the page being deleted. Links to deleted pages are removed from the research map.
- Binder items can be moved with the keyboard and by dragging, and the tree can be browsed with the arrow keys.
- Focus mode now hides the binder and the Project status panel, centres the page, and ends with Escape.
- The Export dialog opens on a profile that can export with the components already installed.
- Clearing local data from Data and privacy now asks inside the app, in your language, instead of with a system prompt.
- Files changed by each version are now listed in the Timeline.

### Fixed
- Letters typed quickly, or while the page was being saved, could disappear from the editor. Every keystroke is now kept.
- The status line now shows that a save is running, and a slow save no longer starts a second one at the same time.
- A file imported right after opening a project could vanish from the reference documents list until the project was opened again.
- Search failed with no results when the text contained a dash, such as a file name like `tide-tables`, or words such as NOT or OR.
- Dragging a note from the writing hub into the open page did nothing. It now inserts the note where it is dropped.
- After inserting an image, the image stayed selected, so the next key or image replaced it.
- Saves made within the same second could appear in the wrong order in the Timeline, so the wrong version could be compared or restored.
- The comparison and restore dialogs, and the day headings of the Timeline, showed Italian labels whatever the interface language.
- A research note with an empty body hid every other note in the Research view.
- Search results could run text from a page as markup; they now show it as plain text.
- Opening a project that no longer exists or cannot be read now says so in plain words.
- Collapsing a folder in the binder no longer loses the page you had selected, and folders keep their open or closed state when the binder changes.
- Section labels inside the binder tree are no longer announced as separators by screen readers.

## [0.2.10] - 2026-12-19

### Added
- Reference documents now open in a panel beside the editor, so you can read a source while you write. The panel can be resized, remembers its width, and closes with one click. On narrow windows it opens over the editor instead of squeezing the text.
- PDFs open in a full viewer: every page is shown as it was printed, text can be selected and copied, and you can move between pages, zoom, or fit the page to the panel width.
- Spreadsheets (xlsx, ods, csv, tsv) open as tables, with one tab per sheet, column letters and row numbers. Dates and numbers appear as they do in the spreadsheet. Very large sheets show their first 2,000 rows and 100 columns.
- E-books (epub) open chapter by chapter, with a chapter list taken from the book's table of contents.
- Presentations (pptx, odp) open as a list of slides with their titles and text.
- Images attached to the project open in the panel.
- Every reference document has an "Open in default app" button. Files that cannot be shown in the panel say so and offer the same button.

### Changed
- OpenDocument text (odt) keeps its headings, lists, tables, bold, italic, links, footnotes and images when shown, instead of appearing as one long line.
- PDFs in the Research view use the same viewer as the panel.

### Fixed
- Text inside PDF attachments is now indexed, so project search finds it. Before, PDF text could not be read and the preview said it was unavailable.
- RTF documents no longer show font tables and formatting codes before the text, and accented letters and typographic quotes appear correctly.
- Web pages (html) attached to the project are shown without their scripts, styles or unsafe links.
- E-books no longer stop at the cover.

## [0.2.9] - 2026-12-19

### Changed
- A calmer, flatter interface: panels, buttons, fields and cards are solid surfaces from the theme, without gloss, glows or blur. Shadows are kept for menus, notifications and dialogs.
- The workspace header now stays on one row at every window size. On narrow windows the Export and New project buttons show only their icon, and the project title and breadcrumb shorten instead of wrapping.
- On narrow windows the editor keeps its width: an opened Project status panel (below 1280 pixels) or binder (below 1024 pixels) opens over the editor instead of squeezing the text. The window no longer scrolls sideways down to its minimum width.
- The editor sheet is now sized for reading, about 76 characters per line, and widens only for the side-by-side preview. The text sits directly on the sheet.
- Save state, word count, word goal, session progress and the citation library now share one status line under the text. The bar above the text holds only the writing tools.
- The binder is a compact tree: each row shows the item's icon and title, and the file path appears when you hover over it.
- The Project status panel lists words, documents, contributors and support items as plain rows, and its sections are separated by lines instead of boxes.
- Labels that used small capitals are now in normal case and slightly larger, and the smallest text in the app is now 12 pixels at 100% zoom.
- Notifications appear at the top right, under the header, so they no longer cover the status line.
- The Timeline counters are now labelled Events, Milestones and Need repair.
- Corkboard cards are more compact: the status label no longer stretches across the card, and there are no empty gaps between title, summary and details.
- Single-line fields and drop-down menus in forms and dialogs use the interface font; longer text boxes keep the writing font.

### Fixed
- The keyboard focus outline is visible again on radio choices, on the support options, in the list of settings sections and on the sortable column headers of the Outliner.
- The success green in the light theme now has enough contrast on every background.
- Collapsed sections in the Project status panel no longer let the keyboard reach the controls hidden inside them.
- Long lines in the editor now wrap at the edge of the sheet. Before, they broke well before the edge because widths were estimated as if the font were monospaced.
- In the Research view on narrow windows, the new note form and the research links no longer overlap.
- The welcome header on the start screen is no longer stretched far taller than its text.

## [0.2.8] - 2026-12-19

### Changed
- Spacing across the interface now follows one scale, so padding and gaps line up between screens. Spacing grows and shrinks with the interface zoom like the text does.
- Every Linux package (AppImage, deb, rpm) is now tested after it is built: it is unpacked to a different location and run with no access to programs installed on the system. The tests start the app, check the bundled export tools by turning Markdown into a PDF, and confirm that the plugin restrictions apply.

### Fixed
- When a plugin changes the document you have open, the editor now shows the plugin's version instead of overwriting it on the next save. If you have unsaved edits, your version is kept and a notice tells you.

## [0.2.7] - 2026-12-18

### Security
- Plugins now run in a separate, locked-down process instead of inside the app. A plugin cannot read or write files, start programs or load system modules, and one that hangs, crashes or uses too much memory is stopped without affecting your work.

### Fixed
- Plugins that have permission to edit documents can now save their changes. The change goes through the normal save path and only affects the project the plugin is running for.

## [0.2.6] - 2026-12-18

### Changed
- Softer, consistent rounded corners across the whole interface: buttons and fields, cards, menus, notifications and dialogs now share one corner scale. Colors are unchanged.
- The writing editor now colors Markdown with the Pecie palette in light and dark themes, instead of generic blue and red.
- Text selection, the text cursor, checkboxes and scrollbars follow the app theme.
- Search results highlight the matching words with a rounded marker.

### Fixed
- The welcome area of the start screen could stay blank: its greeting and title now always appear, with or without reduced motion, and sit centered in their card.
- Tooltips and option lists had no inner spacing; they now have the intended padding.

## [0.2.5] - 2026-12-18

### Changed
- Smaller download and installation: Pecie no longer ships several libraries it did not use.
- Removed unused styles, interface text and code. Nothing changes in how Pecie looks or works.

## [0.2.4] - 2026-12-18

### Fixed
- Settings are now saved safely. If Pecie closes unexpectedly while saving, your preferences and recent projects are no longer lost.

### Changed
- Simpler internal code for settings, documents, notes, sharing and previews. Nothing changes in how Pecie looks or works.

## [0.2.3] - 2026-12-18

### Fixed
- The app and its checks now always run the current project and settings validation code. Outdated copies left over from an early build could take its place without notice.

### Changed
- Removed unused code and translations. Nothing changes in how Pecie looks or works.

## [0.2.2] - 2026-12-08

### Added
- A monthly invitation to support Pecie. It appears once, on the first launch of each new month, after your profile has loaded and the first-run tour has ended. Nothing is shown during your first month, missed months never pile up, and you can close it at once with "Not now", the close button or Esc.
- The invitation is available in all six interface languages and follows your theme. You can pick 5, 10, 25 or 50 €, or another amount. PayPal opens in your browser only when you choose to give; Pecie never collects or stores payment details.

### Fixed
- Windows packages: the bundled Pandoc runtime is now unpacked with the system `tar.exe`, so the Windows build no longer breaks when PowerShell 7 modules interfere. Unpacking errors stop the build at once, and the checksum and binary checks still run.
- Importing a shared package now compacts the project history before the project opens, so the import completes reliably with recent Git versions.

## [0.2.1] - 2026-10-28

### Added
- Clearer typography across the launcher and the new-project wizard, with a consistent scale for titles, body text and captions.
- Launcher actions show a tooltip that also appears when you reach them with the keyboard.
- Editor toolbar buttons show tooltips with their keyboard shortcuts.
- The export dialog shows a preview, the export log and the details of the selected profile.
- Better accessibility: the page language follows the interface language, and the side panels are announced with a name by screen readers.

### Changed
- Settings now use two panes: a fixed side navigation with icons that highlights the section you are reading, and a single scrolling content pane. The header and the action buttons stay visible. Workspace and Author are separate sections. Below 760 px the navigation becomes a horizontal strip above the content. Scrollbars are thin and follow the theme colors.
- The first-run tour no longer blocks the screen. It highlights the real control, places its card next to it without covering it, and leaves the launcher usable. You can move through it with the arrow keys and close it with Esc. It waits a moment for the screen to settle, keeps focus on the control it points to, and respects reduced-motion settings.
- Writing-assistant chips have a uniform shape, consistent corners and clear hover, pressed and focus states.
- Fields, checkboxes, banners, chips, toggles, tabs, empty states and notifications share one consistent look across the app.

### Fixed
- Interface icons (writing assistant, binder, header, dialogs, launcher, wizard) could disappear on some installations. Every icon is now built into the app, so it renders the same on every system.
- In Settings, the section bar could slide under the area above the buttons and wrap onto two lines.

## [0.2.0] - 2026-09-17

### Added
- A built-in library of more than fifty free editorial fonts: serif faces for long reading and for titles, slab, sans and monospace faces, and highly legible faces. Choose your writing font from the wizard or from Settings, with search, categories and a live preview.

### Changed
- Icons and fonts, including OpenDyslexic and Source Serif 4, now ship inside the app.
- The interface uses IBM Plex Sans and titles use Source Serif 4, so Pecie looks the same on every operating system.
- The workspace fits the window exactly: the header stays in place, the editor and side panels scroll on their own, and the document title is always visible.
- Dialog headers are left-aligned with an icon badge. The launcher title uses the editorial font and is centered.

### Fixed
- The Source Serif 4 title font was never loaded.
- Opening a document no longer scrolls the page down and hides the title and the editor status bar.
- The legacy font preferences "dyslexic" and "classic" now map to OpenDyslexic and Source Serif 4.

## [0.1.9] - 2026-09-10

### Changed
- Building the app now produces the packages for the current system: DEB, RPM and AppImage on Linux, an EXE installer on Windows and a DMG on macOS.

### Fixed
- More reliable RPM packages, and the Debian package no longer includes an empty placeholder file.

## [0.1.8] - 2026-09-10

### Fixed
- Importing a shared package could occasionally fail with an `ENOTEMPTY` error. The import now waits for background history maintenance to finish.

## [0.1.7] - 2026-09-08

### Changed
- New application and interface icons for Linux, Windows and macOS.

### Fixed
- On Linux, the taskbar and windows show the Pecie icon instead of the default Electron icon.
- The icon in the splash screen, the wizard and the launcher keeps a soft white shadow in every theme.

## [0.1.6] - 2026-08-30

### Added
- A portable Linux AppImage is published with the other release packages.

### Fixed
- More reliable Debian and AppImage builds.

## [0.1.5] - 2026-08-30

### Changed
- Maintenance release.

## [0.1.4] - 2026-08-30

### Changed
- Automated, versioned release packages that follow Debian packaging policy.

## [0.1.2] - 2026-08-01

### Fixed
- Application fixes and new icons.

## [0.1.1] - 2026-07-04

### Changed
- Stability release.

## [0.1.0] - 2026-06-22

### Added
- First public release of Pecie.
