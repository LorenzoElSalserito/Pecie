import type { ManualContent } from './structure'

/** Das Handbuch auf Deutsch. */
export const manualDeDE: ManualContent = {
  intro:
    'Alle Funktionen von Pecie, Kapitel für Kapitel: wofür sie da sind, wie Sie sie nutzen und was gut zu wissen ist.',
  searchLabel: 'Im Handbuch suchen',
  searchEmpty: 'Kein Thema passt zu Ihrer Suche.',
  chaptersLabel: 'Kapitel',
  stepsHeading: 'So geht’s',
  tipsHeading: 'Gut zu wissen',
  chapters: {
    start: {
      title: 'Erste Schritte',
      intro:
        'Richten Sie Pecie einmal ein, legen Sie Ihr erstes Projekt an und finden Sie Ihre Projekte wieder.'
    },
    writing: {
      title: 'Schreiben',
      intro: 'Der Editor, seine Werkzeuge und alles, was beim Schreiben einer Seite hilft.'
    },
    organizing: {
      title: 'Das Projekt ordnen',
      intro:
        'Geben Sie dem Projekt eine Struktur, beschreiben Sie jede Seite und betrachten Sie das Werk aus verschiedenen Blickwinkeln.'
    },
    research: {
      title: 'Recherche und Quellen',
      intro: 'Halten Sie Notizen, PDFs, Referenzdokumente und Belege neben dem Text bereit.'
    },
    history: {
      title: 'Verlauf und Fassungen',
      intro:
        'Jede gespeicherte Fassung bleibt verfügbar: vergleichen, zurückholen und wichtige Momente markieren.'
    },
    output: {
      title: 'Export und Weitergabe',
      intro: 'Machen Sie aus dem Projekt fertige Dateien oder geben Sie es sicher an andere weiter.'
    },
    settings: {
      title: 'Einstellungen und Hilfe',
      intro: 'Passen Sie Pecie an Ihre Arbeitsweise an und pflegen Sie Ihre lokalen Daten.'
    }
  },
  topics: {
    firstRun: {
      title: 'Der erste Start',
      summary:
        'Beim ersten Öffnen fragt Pecie in einer kurzen Einrichtung, wo Ihre Projekte liegen sollen und wer Sie sind. Beides können Sie später unter {ui.settings} ändern.',
      steps: [
        'Wählen Sie den {ui.workspaceLabel}: Dort werden neue Projekte angelegt.',
        'Füllen Sie Ihr Autorenprofil aus. {ui.authorName} ist Pflicht; Rolle, Einrichtung und Abteilung sind freiwillig.',
        'Wählen Sie die Sprache der Oberfläche und das Farbschema und bestätigen Sie. Pecie öffnet den Startbildschirm.'
      ],
      tips: [
        'Pecie startet in der Sprache Ihres Systems, wenn es eine der acht Sprachen ist, die es spricht.',
        'Das Autorenprofil wird in jedem Projekt wiederverwendet, zum Beispiel auf Titelseiten.'
      ]
    },
    createProject: {
      title: 'Ein Projekt anlegen',
      summary:
        'Ein Projekt ist ein Ordner mit der Endung .pe, der Ihre Seiten, Notizen, Anhänge und den Verlauf enthält. Sie legen es auf dem Startbildschirm an.',
      steps: [
        'Geben Sie den {ui.projectTitle} ein. Pecie schlägt daraus den Ordnernamen vor.',
        'Wählen Sie eine {ui.template} aus den Karten; der Bereich rechts erklärt, was jede vorbereitet.',
        'Wählen Sie die {ui.projectLanguage}: Seitentitel und Starttexte des Projekts werden in dieser Sprache geschrieben.',
        'Prüfen Sie den {ui.destinationDirectory}, ändern Sie ihn bei Bedarf mit {ui.browse} und wählen Sie dann {ui.startWriting}.'
      ],
      tips: [
        'Die Projektsprache kann von der Sprache der Oberfläche abweichen: Sie können mit deutschem Pecie auf Niederländisch schreiben.',
        'Alles bleibt auf Ihrem Computer. Nichts wird ins Internet gesendet.'
      ]
    },
    templates: {
      title: 'Vorlagen',
      summary:
        'Jede Vorlage beginnt das Projekt mit einer Struktur für eine bestimmte Art von Arbeit: leeres Projekt, Abschlussarbeit, wissenschaftlicher Artikel, Buch oder Essay, Handbuch, Zeitschrift, Artikel, Videoskript oder Drehbuch.',
      steps: [
        'Lesen Sie die Karte einer Vorlage: „Geeignet für“, „Anfangsstruktur“ und „Was sie vorbereitet“ beschreiben sie.',
        'Wählen Sie die passendste. Jede Seite und jeden Ordner, den sie anlegt, können Sie umbenennen, verschieben oder löschen.',
        'Füllen Sie die Felder in eckigen Klammern aus, etwa [Abteilung], auf der Titelseite oder im Projektblatt.'
      ],
      tips: [
        'Jede Vorlage enthält einen Schreib-Hub für Notizen und Arbeitsmaterial, das nicht exportiert wird.',
        'Auch später hinzugefügte Seiten beginnen in der Projektsprache.'
      ]
    },
    openProjects: {
      title: 'Projekte öffnen und zuletzt verwendete Projekte',
      summary:
        'Der Startbildschirm listet Ihre zuletzt verwendeten Projekte auf und öffnet jeden anderen Projektordner.',
      steps: [
        'Wählen Sie ein zuletzt verwendetes Projekt oder {ui.quickResume}, um zum letzten zurückzukehren.',
        'Um ein Projekt zu öffnen, das nicht in der Liste steht, wählen Sie {ui.openExisting} und dann seinen .pe-Ordner.',
        'Entfernen Sie ein Projekt mit der Schaltfläche daneben aus der Liste. Der Ordner bleibt unberührt.'
      ],
      tips: [
        'Ein Projekt, dessen Ordner verschoben oder gelöscht wurde, wird mit dem Grund als nicht verfügbar markiert.',
        'Innerhalb eines Projekts bietet {ui.moreActions} die Punkte {ui.openAnotherProject} und {ui.newProject}.'
      ]
    },
    manageProjects: {
      title: 'Projekte archivieren, wiederherstellen und löschen',
      summary:
        '{ui.manageProjects} hält die Liste der aktiven Projekte kurz, ohne dass etwas verloren geht.',
      steps: [
        'Wählen Sie auf dem Startbildschirm {ui.manageProjects}.',
        'Wählen Sie {ui.archiveProject}, um ein Projekt aus der aktiven Liste zu nehmen; {ui.restoreProject} holt es zurück.',
        'Wählen Sie {ui.deleteProject} nur, um den Projektordner von der Festplatte zu entfernen. Pecie fragt vorher nach.'
      ],
      tips: [
        'Löschen entfernt alle Seiten, Anhänge und den Verlauf des Projekts und lässt sich nicht rückgängig machen. Archivieren Sie es, wenn Sie unsicher sind.'
      ]
    },
    recoverProject: {
      title: 'Ein beschädigtes Projekt retten',
      summary:
        'Fehlen die Dateien, die ein Projekt beschreiben, oder sind sie unlesbar, erklärt Pecie das Problem und kann Ihre Texte als neues Projekt wiederaufbauen.',
      steps: [
        'Öffnen Sie das Projekt wie gewohnt. Lässt es sich nicht öffnen, listet ein Fenster die gefundenen Probleme auf.',
        'Wählen Sie {ui.recoveryAction}. Pecie legt neben dem beschädigten Projekt ein neues an, mit den Texten aus docs/ und research/.',
        'Öffnen Sie das neue Projekt und lesen Sie den Wiederherstellungsbericht: Er zeigt, was gerettet wurde und was nicht.'
      ],
      tips: [
        'Der beschädigte Ordner wird nie verändert, Sie können also weiterhin andere Wege der Rettung versuchen.'
      ]
    },
    editor: {
      title: 'Der Arbeitsbereich',
      summary:
        'In einem Projekt hat das Fenster drei Bereiche: links die Struktur, in der Mitte den Editor und rechts das Kontextfenster.',
      steps: [
        'Wählen Sie eine Seite in der Struktur aus, um sie im Editor zu öffnen.',
        'Mit {ui.showStructure} und {ui.showContextPanel} blenden Sie die Seitenleisten ein oder aus, wenn Sie mehr Platz brauchen.',
        'Wechseln Sie die Ansicht über die Reiter oben: {ui.workspaceViewEditor}, {ui.workspaceViewResearch}, {ui.workspaceViewTimeline}, {ui.workspaceViewOutliner}, {ui.workspaceViewCorkboard} und {ui.workspaceViewScrivenings}.'
      ],
      tips: [
        '{ui.backToProjects} führt zum Startbildschirm zurück; Ihre Arbeit wird vorher gespeichert.'
      ]
    },
    formatting: {
      title: 'Text formatieren',
      summary:
        'Seiten werden in Markdown geschrieben, also in einfachem Text mit leichten Zeichen für Überschriften, Hervorhebungen und Listen. Die Formatierungsleiste setzt die Zeichen für Sie.',
      steps: [
        'Markieren Sie einige Wörter oder setzen Sie den Cursor dorthin, wo Sie schreiben möchten.',
        'Wählen Sie eine Schaltfläche der Formatierungsleiste: Überschrift, fett, kursiv, Listen, Zitat, Link, Fußnote, Tabelle und mehr.',
        'Oder nutzen Sie die Tastatur: Jede Schaltfläche zeigt ihr Kürzel, etwa Strg+B für fett (Cmd+B unter macOS).'
      ],
      tips: [
        'Der Bereich {ui.guideCenterSectionMarkdown} dieser Hilfe zeigt jedes Zeichen mit einem Beispiel zum Kopieren.'
      ]
    },
    editorViews: {
      title: 'Schreiben, Vorschau oder beides',
      summary:
        'Der Editor zeigt den Text so, wie Sie ihn schreiben, so, wie er aussehen wird, oder beides nebeneinander.',
      steps: [
        'Wählen Sie {ui.editorViewWrite}, um den Markdown-Text zu schreiben.',
        'Wählen Sie {ui.editorViewPreview}, um die Seite formatiert zu lesen, mit Bildern, Tabellen und Diagrammen.',
        'Wählen Sie {ui.editorViewSplit}, um auf einer Seite zu schreiben und auf der anderen das Ergebnis zu sehen.'
      ],
      tips: ['In der Vorschau öffnet ein Link auf eine andere Seite diese Seite.']
    },
    saving: {
      title: 'Speichern',
      summary:
        'Pecie speichert Ihre Seite beim Schreiben von selbst. Manuelles Speichern legt zusätzlich eine Fassung in der Zeitleiste an.',
      steps: [
        'Schreiben Sie: Nach einer kurzen Pause wird die Seite automatisch gespeichert.',
        'Wählen Sie {ui.saveNow} oder drücken Sie Strg+S (Cmd+S unter macOS), wenn Sie einen Stand erreicht haben, den Sie behalten möchten: Pecie speichert und legt einen Sicherungspunkt an.',
        'Achten Sie auf die Statusleiste: Sie zeigt ungespeicherte Änderungen und wann die Seite gespeichert wurde.'
      ],
      tips: [
        'Schlägt das Speichern fehl, bleibt Ihr Text im Editor und Pecie nennt den Grund. Nichts geht verloren.'
      ]
    },
    focusModes: {
      title: 'Fokusmodus und Schreibmaschinenmodus',
      summary: 'Zwei Wege, die Aufmerksamkeit beim Text zu halten.',
      steps: [
        'Wählen Sie {ui.focusMode} in der Statusleiste: Die Seitenleisten verschwinden und der Text steht in der Mitte. Mit Esc verlassen Sie den Modus.',
        'Wählen Sie {ui.typewriterMode}: Die Zeile, in der Sie schreiben, bleibt nahe der Bildschirmmitte.'
      ],
      tips: ['Sie können beide Modi gleichzeitig nutzen.']
    },
    wordGoal: {
      title: 'Wortzählung und Ziele',
      summary:
        'Die Statusleiste zählt die Wörter der Seite. Sie können jeder Seite ein Ziel geben und Ihren Fortschritt verfolgen.',
      steps: [
        'Wählen Sie {ui.setWordGoal} in der Statusleiste.',
        'Geben Sie die angestrebte Wortzahl ein und speichern Sie das Ziel.',
        'Die Statusleiste zeigt, wie weit Sie sind; Sie können das Ziel jederzeit ändern oder entfernen.'
      ],
      tips: ['Das Kontextfenster zeigt außerdem die in der aktuellen Sitzung geschriebenen Wörter.']
    },
    fonts: {
      title: 'Schriften',
      summary:
        'Eine Schrift gilt für die ganze Oberfläche und als Standardschrift Ihrer Dokumente. Teile einer Seite können eine andere Schrift erhalten, wie in einer Textverarbeitung.',
      steps: [
        'Öffnen Sie {ui.settings} und wählen Sie {ui.fontPickerChange} unter {ui.fontPreference}. Suchen oder blättern Sie nach Art und bestätigen Sie.',
        'Um die Schrift einer Passage zu ändern, markieren Sie sie und wählen Sie eine Schrift unter {ui.markdownFont} in der Formatierungsleiste.',
        'Wählen Sie {ui.markdownFontDefault}, um der Passage wieder die Standardschrift zu geben.'
      ],
      tips: [
        'Alle Schriften sind in Pecie enthalten, und PDF-Exporte betten sie ein: Das PDF sieht auf jedem Computer gleich aus.',
        'DOCX-, ODT- und HTML-Exporte behalten den Text, aber nicht die Schrift einzelner Passagen.'
      ]
    },
    images: {
      title: 'Bilder',
      summary: 'Bilder werden ins Projekt kopiert und reisen so mit ihm.',
      steps: [
        'Wählen Sie {ui.markdownImage} in der Formatierungsleiste und eine PNG-, JPG-, WebP- oder GIF-Datei.',
        'Schreiben Sie den {ui.imageDialogAltText}: Er beschreibt das Bild für Menschen, die es nicht sehen können.',
        'Wählen Sie {ui.imageDialogConfirm}. Das Bild erscheint in der Vorschau und in Exporten.'
      ],
      tips: [
        'Nutzt eine Seite Bilder aus Ordnern außerhalb des Projekts, bietet Pecie {ui.externalImagesAction} an, damit das Projekt vollständig bleibt.',
        'Dasselbe Bild, zweimal eingefügt, wird nur einmal gespeichert.'
      ]
    },
    visualBlocks: {
      title: 'Diagramme, Mindmaps und Grafiken',
      summary:
        'Pecie zeichnet Diagramme, Mindmaps und Grafiken aus einer kurzen Textbeschreibung, die in der Seite steht.',
      steps: [
        'Wählen Sie {ui.visualBlocksMermaid}, {ui.visualBlocksMarkmap} oder {ui.visualBlocksChart} in der Formatierungsleiste.',
        'Bearbeiten Sie das Beispiel, das Pecie einfügt: Namen, Schritte, Werte.',
        'Öffnen Sie die Vorschau, um die Zeichnung zu sehen. Exporte enthalten sie als Bild.'
      ],
      tips: [
        'Bildunterschriften unter Diagrammen folgen in Vorschau und Export der Projektsprache.'
      ]
    },
    pageLinks: {
      title: 'Links zwischen Seiten',
      summary:
        'Schreiben Sie den Titel einer anderen Seite in doppelte eckige Klammern, um auf sie zu verlinken.',
      steps: [
        'Tippen Sie [[Seitentitel]] in den Text. Für andere angezeigte Wörter schreiben Sie [[Seitentitel|angezeigter Text]].',
        'Wählen Sie den Link in der Vorschau mit Maus oder Tastatur, um die Seite zu öffnen.',
        'Öffnen Sie das Kontextfenster: {ui.backlinksTitle} listet die Seiten und Notizen auf, die auf die gerade gelesene Seite verweisen.'
      ],
      tips: [
        'Ein Link auf eine Seite, die es nicht gibt, wird als fehlend markiert: Legen Sie eine Seite mit diesem Titel an, um ihn zu vervollständigen.',
        'Bevor Sie eine Seite löschen, sagt Pecie Ihnen, wie viele Links auf sie dann nicht mehr funktionieren.'
      ]
    },
    pageOutline: {
      title: 'Gliederung der Seite',
      summary:
        'Die Überschriften der Seite bilden eine Gliederung, mit der Sie sich in langen Texten bewegen.',
      steps: [
        'Schreiben Sie Überschriften mit #, ## und so weiter.',
        'Öffnen Sie {ui.documentOutline} im Kontextfenster.',
        'Wählen Sie eine Überschrift, um im Editor oder in der Vorschau dorthin zu springen.'
      ],
      tips: []
    },
    pageMarkers: {
      title: 'Seitenenden',
      summary:
        'Für Formate mit Seiten wie PDF zeigt Pecie an, wo jede Seite voraussichtlich endet.',
      steps: [
        'Wählen Sie {ui.showPageMarkers} in der Statusleiste.',
        'Lesen Sie die Markierungen in der Vorschau: Sie schätzen, wo die Seitenumbrüche liegen.'
      ],
      tips: [
        'Die Markierungen sind eine Schätzung: Das endgültige Layout hängt vom Export ab. Formate ohne feste Seiten wie EPUB haben keine.'
      ]
    },
    structure: {
      title: 'Die Struktur des Projekts',
      summary:
        'Die Struktur links enthält Seiten und Ordner in Lesereihenfolge. Ordner fassen Seiten zusammen; Seiten enthalten den Text.',
      steps: [
        'Wählen Sie {ui.newNode}, entscheiden Sie zwischen Seite und Ordner, geben Sie einen Titel ein und wählen Sie die Position.',
        'Eine neue Seite kann leer beginnen, mit einem Muster (Kapitel, Notizen, Szene) oder als Kopie einer anderen Seite ({ui.newNodeContentSourceDuplicate}).',
        'Ziehen Sie Seiten und Ordner, um sie neu zu ordnen oder in einen anderen Ordner zu verschieben.',
        'Mit {ui.binderMoveInto} und {ui.binderMoveOut} wechseln Sie den Ordner ohne Ziehen; {ui.deleteNode} löscht nach einer Bestätigung.'
      ],
      tips: [
        'Wer einen Ordner löscht, löscht auch die Seiten darin. Pecie zeigt vor der Bestätigung, wie viele es sind.'
      ]
    },
    structureKeyboard: {
      title: 'Die Struktur mit der Tastatur',
      summary: 'In der Struktur funktioniert alles ohne Maus.',
      steps: [
        'Pfeil nach oben und unten wechselt zwischen Einträgen; Pos1 und Ende springen zum ersten und letzten.',
        'Pfeil nach rechts öffnet einen Ordner, Pfeil nach links schließt ihn oder geht zum übergeordneten Ordner.',
        'Eingabe öffnet die ausgewählte Seite im Editor.',
        'Alt mit den Pfeiltasten verschiebt den Eintrag: nach oben, nach unten, in den Ordner darüber oder aus seinem Ordner heraus. Entf löscht ihn nach einer Bestätigung.'
      ],
      tips: []
    },
    pageDetails: {
      title: 'Seitendetails',
      summary:
        'Jede Seite kann einen Status, Schlagwörter, eine kurze Zusammenfassung und eine Exportentscheidung haben.',
      steps: [
        'Öffnen Sie {ui.pageDetailsTitle} im Kontextfenster.',
        'Wählen Sie den Status: Entwurf, In Arbeit, Zu überprüfen oder Fertig.',
        'Fügen Sie {ui.pageDetailsTags} durch Kommas getrennt hinzu und schreiben Sie eine {ui.pageDetailsSummary}.',
        'Deaktivieren Sie {ui.pageDetailsIncludeInExport} für Seiten, die nicht ins fertige Dokument sollen.'
      ],
      tips: ['Gliederung, Pinnwand und Suche verwenden diese Angaben.']
    },
    writingHub: {
      title: 'Schreib-Hub und Notizen',
      summary:
        'Der Schreib-Hub sammelt Notizen, Entwürfe, Quellen und Anhänge. Sie unterstützen Ihre Arbeit und werden nicht exportiert.',
      steps: [
        'Öffnen Sie den Ordner des Schreib-Hubs in der Struktur und fügen Sie Notizen wie jede andere Seite hinzu.',
        'Um eine Notiz in einer Seite zu verwenden, ziehen Sie sie aus der Struktur in den Editor: Ihr Text wird dort eingefügt, wo Sie sie ablegen.',
        'Bewahren Sie Dateien und Dokumente mit {ui.importAttachment} im Projekt auf.'
      ],
      tips: []
    },
    outliner: {
      title: 'Gliederung',
      summary:
        'Eine Tabelle aller Seiten mit Status, Schlagwörtern, letzter Änderung und Exportentscheidung.',
      steps: [
        'Wählen Sie {ui.workspaceViewOutliner} unter den Ansichten.',
        'Überblicken Sie das Projekt und erkennen Sie Seiten, die noch Arbeit brauchen.',
        'Wählen Sie einen Titel, um die Seite auszuwählen; ein zweites Mal öffnet sie im Editor.'
      ],
      tips: []
    },
    corkboard: {
      title: 'Pinnwand',
      summary:
        'Jede Seite als Karte mit ihrer Zusammenfassung, wie Karteikarten an einer Pinnwand.',
      steps: [
        'Wählen Sie {ui.workspaceViewCorkboard} unter den Ansichten.',
        'Lesen Sie die Zusammenfassungen, um den Ablauf des Werks zu prüfen.',
        'Wählen Sie eine Karte, um die Seite auszuwählen; ein zweites Mal öffnet sie.'
      ],
      tips: [
        'Eine Karte ohne Zusammenfassung verweist auf die Seitendetails, wo Sie eine schreiben können.'
      ]
    },
    scrivenings: {
      title: 'Fließtext',
      summary: 'Lesen und bearbeiten Sie mehrere Seiten hintereinander wie einen einzigen Text.',
      steps: [
        'Wählen Sie {ui.workspaceViewScrivenings} unter den Ansichten.',
        'Wählen Sie die Seiten: {ui.scriveningsSelectAll}, {ui.scriveningsUseBinderSelection} oder einzeln per Häkchen.',
        'Bearbeiten Sie jede Seite direkt: Jede wird in ihrer eigenen Datei gespeichert, von selbst oder mit Strg+S.',
        'Wählen Sie {ui.scriveningsOpenInEditor}, um mit allen Werkzeugen des Editors an einer Seite weiterzuarbeiten.'
      ],
      tips: []
    },
    search: {
      title: 'Suche, Filter und gespeicherte Suchen',
      summary:
        'Die Suche findet Wörter in Titeln, Seiten, Notizen, Dateinamen von Anhängen und im Text von Referenzdokumenten.',
      steps: [
        'Wählen Sie {ui.globalSearchTitle} im Strukturbereich und geben Sie ein, was Sie suchen.',
        'Grenzen Sie die Ergebnisse mit den {ui.searchFiltersLegend} ein: Schlagwort, Status, Typ, Änderungsdatum oder Änderungen nach einem Meilenstein.',
        'Wählen Sie {ui.savedSearchSave}, um eine häufig genutzte Suche zu behalten; sie wird im Projekt gespeichert.'
      ],
      tips: [
        'Wählen Sie ein Ergebnis, um die Seite oder das Dokument zu öffnen, in dem es gefunden wurde.'
      ]
    },
    researchView: {
      title: 'Die Recherche-Ansicht',
      summary:
        'Ein Raum für Recherchenotizen und PDFs, mit dem Manuskript verknüpft, aber von Exporten ausgeschlossen.',
      steps: [
        'Wählen Sie {ui.workspaceViewResearch} unter den Ansichten.',
        'Legen Sie mit {ui.researchCreateNoteAction} eine Notiz an und wählen Sie ihre Art: Idee, methodisch, verworfen oder Betreuung.',
        'Fügen Sie mit {ui.researchImportPdfAction} PDFs hinzu und lesen Sie sie neben Ihren Notizen.',
        'Verknüpfen Sie eine Notiz mit einem PDF oder einer Seite und geben Sie die Art an: stützt, widerspricht oder erweitert.'
      ],
      tips: ['Verknüpfungen zu Seiten erscheinen im Kontextfenster der jeweiligen Seite.']
    },
    referenceDocuments: {
      title: 'Referenzdokumente',
      summary:
        'Bewahren Sie PDFs, E-Books, Tabellen, Präsentationen und Textdokumente im Projekt auf und lesen Sie sie neben Ihrer Seite.',
      steps: [
        'Wählen Sie im Kontextfenster {ui.importAttachment} oder ziehen Sie die Dateien dorthin.',
        'Wählen Sie ein Dokument: Es öffnet sich neben dem Editor. PDFs haben Seitennavigation und Zoom, E-Books Kapitel, Tabellen Blätter.',
        'Wählen Sie {ui.referenceOpenExternal} für Formate, die Pecie nicht selbst anzeigen kann.'
      ],
      tips: [
        'Jede Datei darf bis zu 500 MB groß sein. Die Suche findet auch Wörter in diesen Dokumenten.'
      ]
    },
    citations: {
      title: 'Belege und Literaturverzeichnis',
      summary:
        'Zitieren Sie Ihre Quellen mit Schlüsseln aus einer Literaturdatei; Exporte machen daraus Belege und ein Literaturverzeichnis im gewählten Stil.',
      steps: [
        'Bewahren Sie Ihre Quellen im Projekt auf, in citations/references.bib (BibTeX) oder in einer CSL-JSON-Datei.',
        'Wählen Sie {ui.markdownCitation} in der Formatierungsleiste oder tippen Sie @: Pecie schlägt passende Schlüssel vor.',
        'Im Kontextfenster legt {ui.citationProfilesTitle} den Zitierstil des Projekts fest und listet Probleme auf, die vor dem Export zu beheben sind.'
      ],
      tips: ['Die Überschrift des Literaturverzeichnisses folgt der Projektsprache.']
    },
    timeline: {
      title: 'Zeitleiste und Meilensteine',
      summary:
        'Die Zeitleiste listet die Fassungen des Projekts: Sicherungspunkte beim manuellen Speichern, Meilensteine mit eigenem Namen und Wiederherstellungen.',
      steps: [
        'Wählen Sie {ui.workspaceViewTimeline} unter den Ansichten.',
        'Wählen Sie {ui.timelineCreateMilestone}, geben Sie einen klaren Namen und auf Wunsch eine Notiz ein, zum Beispiel „Entwurf an die Betreuerin geschickt“.',
        'Ist ein Ereignis als unstimmig markiert, wählen Sie {ui.timelineRepair}.'
      ],
      tips: ['Ein Meilenstein braucht mindestens eine Änderung seit dem vorigen.']
    },
    compareRestore: {
      title: 'Fassungen vergleichen und wiederherstellen',
      summary:
        'Vergleichen Sie eine Seite mit einer früheren Fassung und holen Sie die ganze Seite oder nur eine Passage zurück.',
      steps: [
        'Wählen Sie {ui.comparePreviousVersion} in der Zeitleiste oder im Kontextfenster.',
        'Lesen Sie die Unterschiede zwischen der früheren und der aktuellen Fassung.',
        'Wählen Sie {ui.restoreThisVersion}, um die ganze Seite zurückzuholen, oder markieren Sie eine Passage und wählen Sie {ui.restoreSelectedText}.'
      ],
      tips: [
        'Wiederherstellen löscht nie den Verlauf: Die aktuelle Fassung bleibt in der Zeitleiste.'
      ]
    },
    expertTools: {
      title: 'Expertenwerkzeuge',
      summary:
        'Für Fortgeschrittene: der technische Verlauf des Projekts, Markierungen an Fassungen, ein geführtes Zurücksetzen des ganzen Projekts und die Protokolle der Anwendung.',
      steps: [
        'Aktivieren Sie den {ui.expertModeTitle} unter {ui.settings}.',
        'Öffnen Sie im Projekt {ui.moreActions} und wählen Sie {ui.expertToolsTitle}.',
        'Nutzen Sie die Reiter {ui.expertTabHistory}, {ui.expertTabTags}, {ui.expertTabReset} und {ui.expertTabLogs}.'
      ],
      tips: [
        'Das geführte Zurücksetzen zeigt jede Datei, die sich ändert, und verlangt die Eingabe des Projekttitels. Noch nicht festgehaltene Arbeit wird vorher in einem Sicherungspunkt bewahrt.'
      ]
    },
    export: {
      title: 'Export',
      summary:
        'Pecie exportiert nach PDF, DOCX, ODT, RTF, EPUB, LaTeX, JATS XML, TEI XML, Markdown und reinen Text.',
      steps: [
        'Wählen Sie {ui.export} in der Kopfzeile.',
        'Wählen Sie {ui.format} und {ui.scope}: {ui.currentDocument} oder {ui.wholeProject}.',
        'Prüfen Sie das {ui.exportProfile} und den {ui.outputPath}, den Pecie aus dem Titel vorschlägt.',
        'Wählen Sie {ui.startExport}.'
      ],
      tips: [
        'Seiten, die laut Seitendetails nicht exportiert werden, bleiben außen vor.',
        'Fehlt etwas, sagt die Meldung, was und wie Sie es beheben.'
      ]
    },
    exportPreview: {
      title: 'Vorschau vor dem Export',
      summary: 'Sehen Sie das Ergebnis, bevor die Datei geschrieben wird.',
      steps: [
        'Aktivieren Sie im Exportfenster {ui.exportPreviewBeforeSave}.',
        'Starten Sie den Export: Zuerst öffnet sich die Vorschau, Seite für Seite.',
        'Wählen Sie {ui.exportPreviewConfirm}, um die Datei zu schreiben, oder {ui.exportPreviewModify}, um zurückzugehen und etwas zu ändern.'
      ],
      tips: [
        'Die Wahl wird je Exportprofil gespeichert. Der leichteste Vorschaumodus schaltet die vollständige Vorschau ab.'
      ]
    },
    exportComponents: {
      title: 'Export-Komponenten',
      summary:
        'Die Programme, die die Dateien erzeugen, sind in Pecie enthalten. Einige optionale Profile brauchen zusätzliche, auf dem Computer installierte Komponenten.',
      steps: [
        'Öffnen Sie {ui.settings} und wählen Sie {ui.exportRuntimeSettingsTitle}.',
        'Lesen Sie, welche Komponenten enthalten sind und welche fehlen.',
        'Nachdem Sie eine Komponente installiert haben, wählen Sie {ui.exportRuntimeRefresh}.'
      ],
      tips: ['Pecie lädt nie etwas im Hintergrund herunter.']
    },
    share: {
      title: 'Ein Projekt sicher weitergeben',
      summary:
        'Erstellen Sie ein Paket des Projekts für andere und importieren Sie Pakete, die Sie erhalten.',
      steps: [
        'Wählen Sie {ui.shareTitle} in der Kopfzeile.',
        'Wählen Sie, was hinein soll: nur die aktuelle Fassung oder zusätzlich Angaben der Zeitleiste, der ganze Verlauf oder ausgewählte Meilensteine.',
        'Wählen Sie {ui.sharePreviewAction}, um zu sehen, was hineinkommt und was draußen bleibt, dann {ui.shareCreateAction}.',
        'Um ein Paket zu öffnen, wählen Sie {ui.shareImportAction}, die .pe-share-Datei und den Importmodus.'
      ],
      tips: [
        'Ein Paket mit Verlauf kann früher gelöschten Text wiederherstellbar machen. Die Datenschutzprüfung warnt Sie, bevor Sie es erstellen.'
      ]
    },
    settingsGeneral: {
      title: 'Arbeitsbereich, Autor und Sprache',
      summary:
        '{ui.settings} enthalten Ihre Vorlieben. Sie öffnen sie auf dem Startbildschirm oder in einem Projekt über {ui.moreActions}.',
      steps: [
        'Ändern Sie den {ui.workspaceLabel}, in dem neue Projekte angelegt werden.',
        'Aktualisieren Sie Ihr Autorenprofil.',
        'Wählen Sie die {ui.uiLanguage}: Italienisch, Englisch, Deutsch, Spanisch, Französisch, Niederländisch, Polnisch oder Portugiesisch.',
        'Wählen Sie {ui.save}, um die Änderungen zu behalten, oder {ui.cancel}, um sie zu verwerfen.'
      ],
      tips: []
    },
    appearance: {
      title: 'Farbschema, Zoom und Schrift',
      summary: 'Bestimmen Sie, wie Pecie aussieht: hell oder dunkel, Größe und Schrift.',
      steps: [
        'Wählen Sie das {ui.theme}: hell, dunkel oder wie im System.',
        'Wählen Sie den {ui.uiZoom}, um alles größer oder kleiner darzustellen.',
        'Wählen Sie die {ui.fontPreference}; auf Lesbarkeit ausgelegte Schriften sind zusammengefasst.'
      ],
      tips: [
        'Änderungen sind schon beim Auswählen zu sehen; {ui.cancel} stellt das vorherige Aussehen wieder her.'
      ]
    },
    previewModes: {
      title: 'Vorschaumodi',
      summary: 'Wählen Sie, wie viel Arbeit die Vorschau leistet, passend zu Ihrem Computer.',
      steps: [
        'Öffnen Sie {ui.settings} und wählen Sie {ui.previewSettingsTitle}.',
        'Wählen Sie einen {ui.previewModeLabel}: den leichtesten für ältere Computer, den vollständigen für die genaueste Vorschau.'
      ],
      tips: [
        'Der leichteste Modus behält die Seitenend-Markierungen, schaltet aber einige Vorschauen ab, auch die vollständige Exportvorschau.'
      ]
    },
    privacyData: {
      title: 'Daten und Datenschutz',
      summary:
        'Sehen Sie, was Pecie auf Ihrem Computer speichert, und räumen Sie auf, was nicht gebraucht wird.',
      steps: [
        'Öffnen Sie {ui.settings} und wählen Sie {ui.privacyDashboardTitle}.',
        'Lesen Sie die Liste: Zu jedem Eintrag steht, ob er sensible Daten enthalten kann und ob er gelöscht werden darf.',
        'Starten Sie eine Bereinigung, etwa der Protokolle oder Zwischenspeicher. Pecie fragt vorher nach.',
        'Vor der Deinstallation entfernt {ui.prepareUninstall} Einstellungen, Autorenprofil und Protokolle.'
      ],
      tips: ['Bereinigungen berühren nie den Text Ihrer Projekte.']
    },
    plugins: {
      title: 'Plugins',
      summary:
        'Plugins erweitern Pecie um Funktionen. Sie laufen abgeschottet und erhalten nur die Berechtigungen, die sie angeben.',
      steps: [
        'Öffnen Sie {ui.settings} und wählen Sie {ui.pluginManagerTitle}.',
        'Wählen Sie {ui.pluginPackInstall} und öffnen Sie eine .pe-plugin-Datei. Vor der Installation zeigt Pecie, wer das Plugin gemacht hat, was es ändern kann und wann es läuft.',
        'Lesen Sie die Berechtigungen jedes Plugins und schalten Sie es dann ein oder aus.'
      ],
      tips: [
        'Ein Plugin mit einem Problem wird mit dem Grund aufgeführt und nicht geladen.',
        'Nach einer Aktualisierung bleibt die vorherige Version erhalten: Eine Schaltfläche stellt sie wieder her.',
        'Ändern sich die Dateien eines installierten Plugins, führt Pecie es nicht mehr aus, bis Sie es erneut installieren.'
      ]
    },
    aiAssistants: {
      title: 'KI-Assistenten',
      summary:
        'Ein Assistent wie Claude oder Codex kann über MCP an einem Projekt arbeiten, wenn Sie das möchten. Alles ist aus, bis Sie ein Projekt freigeben.',
      steps: [
        'Öffnen Sie {ui.settings} und wählen Sie {ui.assistantsTitle}.',
        'Wählen Sie neben dem Projekt {ui.assistantsRead} oder {ui.assistantsWrite}.',
        'Wählen Sie unter {ui.assistantsConnect} Ihren Assistenten und kopieren Sie den Text. Für Claude Code führen Sie ihn in einem Terminal aus; bei den anderen fügen Sie ihn in ihre Konfigurationsdatei ein und starten sie neu.',
        'Fragen Sie den Assistenten etwas zum Projekt, zum Beispiel welche Seiten noch geprüft werden müssen.'
      ],
      tips: [
        'Alles geschieht auf diesem Computer: Pecie öffnet keine Verbindung. Der Assistent startet den Server von Pecie, auch wenn Pecie geschlossen ist. Was er liest, wird an das Unternehmen gesendet, das ihn betreibt.',
        'Mit {ui.assistantsWrite} kann er Seiten hinzufügen, ihren Text und ihre Details ändern, Meilensteine anlegen und mit den Profilen des Projekts exportieren. Er kann nichts löschen oder verschieben und keine exportierte Datei ersetzen.',
        'Die {ui.timelineTitle} behält eine Version von vor seiner ersten Änderung und eine nach jeder Änderung an einem Text. So können Sie vergleichen und zurückgehen.',
        'Ändert er die Seite, an der Sie gerade schreiben, bleibt Ihr Text; seine Version ist in der {ui.timelineTitle}.',
        'Wählen Sie {ui.assistantsOff}, und der Assistent verliert sofort den Zugriff.'
      ]
    },
    templatePacks: {
      title: 'Vorlagenpakete',
      summary:
        'Vorlagenpakete bringen fertige Exportprofile mit den Vorlagen und Stilen, die sie verwenden. Sie werden als .pe-template-Dateien geliefert.',
      steps: [
        'Öffnen Sie {ui.settings} und wählen Sie {ui.templatePacksTitle}.',
        'Wählen Sie {ui.templatePacksInstall} und dann die .pe-template-Datei. Pecie prüft jede Datei des Pakets vor der Installation.',
        'Bringt das Paket Projektstrukturen mit, finden Sie sie beim Anlegen eines Projekts unter den Karten bei {ui.template}. Das neue Projekt enthält bereits die Profile und Textstile des Pakets.',
        'Wählen Sie bei geöffnetem Projekt {ui.templatePacksAddToProject}: Die Profile des Pakets werden in das Projekt kopiert und erscheinen unter {ui.export}.',
        'Bringt das Paket Textstile mit, setzen Sie den Cursor in einen Absatz oder markieren Sie einige Wörter und wählen Sie einen Stil unter {ui.markdownStyle} in der Formatierungsleiste. {ui.markdownStyleNone} entfernt ihn. Die Stile erscheinen auch in Ihren Exporten für Word, LibreOffice, PDF, Web und E-Book.',
        'Nach einer Aktualisierung holt die Schaltfläche mit der vorherigen Versionsnummer diese zurück; {ui.templatePacksRemove} nimmt das Paket aus Pecie heraus.',
        'Um zu prüfen, von wem ein Paket stammt, wählen Sie {ui.publisherKeysAdd} unter {ui.publisherKeysTitle}, dann die Schlüsseldatei des Herausgebers, und vergleichen Sie den angezeigten Code mit dem des Herausgebers.',
        'Wenn eine Organisation diesen Computer verwaltet, stehen ihre Regeln hier: welche Pakete und Plugins erlaubt sind und welchen Herausgebern für alle vertraut wird.'
      ],
      tips: [
        'Ein Paket kann Seite, Kopfzeilen und Stile für PDF, DOCX und ODT mitbringen und auch eine Vorlage für reinen Text.',
        'Ein Paket kann das PDF auch Seite für Seite gestalten: Umschlag, Inhaltsverzeichnis, Kolumnentitel, Kapitelanfänge und QR-Codes, ausgefüllt mit den Angaben des Projekts.',
        'Ein Paket mit fehlenden, veränderten oder unsicheren Dateien wird abgelehnt, und das bereits Installierte bleibt unverändert.'
      ]
    },
    expertMode: {
      title: 'Expertenmodus',
      summary:
        'Der Expertenmodus schaltet die erweiterten Werkzeuge frei. Er ist zunächst aus und lässt sich jederzeit wieder abschalten.',
      steps: [
        'Öffnen Sie {ui.settings} und wählen Sie {ui.expertModeTitle}.',
        'Wählen Sie {ui.expertModeToggle} und speichern Sie.'
      ],
      tips: [
        'Jedes Werkzeug zeigt seine Risikostufe, und heikle Aktionen fragen immer nach einer Bestätigung.'
      ]
    },
    helpAndSupport: {
      title: 'Hilfe, Fehler melden und Unterstützung',
      summary: 'Diese Hilfe, die geführten Touren, Fehlermeldungen und das Projekt hinter Pecie.',
      steps: [
        'Öffnen Sie jederzeit das {ui.guideCenterTitle}: Es enthält dieses Handbuch, die geführten Touren, die Markdown-Hilfe und die Tastenkürzel.',
        'Um einen Fehler zu melden, öffnen Sie {ui.settings} und wählen Sie {ui.sendBugReport}: Ihr E-Mail-Programm öffnet sich, nach Möglichkeit mit angehängtem Protokoll.',
        '{ui.info} zeigt die Version von Pecie.'
      ],
      tips: [
        'Pecie ist kostenlos. Einmal im Monat fragt eine kurze Einladung, ob Sie es unterstützen möchten; Sie können sie immer schließen.'
      ]
    }
  },
  markdown: {
    intro: [
      'Seiten in Pecie sind einfacher Text in Markdown: Wenige Zeichen wie # oder ** sagen, was eine Überschrift ist, was fett ist, was eine Liste ist. Sie können die Zeichen selbst tippen oder die Formatierungsleiste schreiben lassen.',
      'Jedes Beispiel zeigt links, was Sie tippen, und rechts das Ergebnis. Markieren Sie ein Beispiel, um es zu kopieren.'
    ],
    sections: [
      {
        title: 'Grundlagen',
        intro: 'Diese Zeichen funktionieren überall: in der Vorschau und in jedem Exportformat.',
        items: [
          {
            title: 'Überschriften',
            description:
              'Ein bis sechs # gefolgt von einem Leerzeichen. Überschriften bilden die Gliederung der Seite und das Inhaltsverzeichnis der Exporte.',
            snippet: '# Kapiteltitel\n## Abschnitt\n### Unterabschnitt'
          },
          {
            title: 'Absätze und Zeilenumbrüche',
            description:
              'Lassen Sie zwischen Absätzen eine Leerzeile. Ein einfacher Zeilenumbruch bleibt im selben Absatz.',
            snippet: 'Erster Absatz, in einer Zeile.\n\nZweiter Absatz,\nder hier weitergeht.'
          },
          {
            title: 'Fett und kursiv',
            description:
              'Zwei Sternchen für fett, ein Unterstrich oder Sternchen für kursiv. Beides lässt sich kombinieren.',
            snippet: '**fetter Text**\n_kursiver Text_\n**_fett und kursiv_**'
          },
          {
            title: 'Listen',
            description:
              'Ein Bindestrich und ein Leerzeichen beginnen einen Aufzählungspunkt, eine Zahl und ein Punkt eine nummerierte Liste. Vier Leerzeichen Einzug verschachteln.',
            snippet:
              '- Erster Punkt\n- Zweiter Punkt\n    - Detail\n\n1. Erster Schritt\n2. Zweiter Schritt'
          },
          {
            title: 'Zitate',
            description: 'Beginnen Sie die Zeile mit >, um eine Passage als Zitat abzusetzen.',
            snippet: '> Schreiben ist Umschreiben.'
          },
          {
            title: 'Links',
            description:
              'Die angezeigten Wörter in eckigen Klammern, die Adresse in runden Klammern.',
            snippet: '[Website des Projekts](https://example.com)\n<https://example.com>'
          },
          {
            title: 'Bilder',
            description:
              'Wie ein Link mit vorangestelltem !. Die Wörter in Klammern beschreiben das Bild für Menschen, die es nicht sehen können. Die Formatierungsleiste kopiert das Bild für Sie ins Projekt.',
            snippet: '![Umschlag der Erstausgabe](assets/images/cover.png)',
            rendered: false
          },
          {
            title: 'Trennlinie',
            description:
              'Drei Bindestriche in einer eigenen Zeile ziehen eine Linie zwischen zwei Teilen des Textes.',
            snippet: 'Ende des ersten Teils.\n\n---\n\nBeginn des zweiten Teils.'
          }
        ]
      },
      {
        title: 'Erweiterte Syntax',
        intro:
          'Weit verbreitet und von den Exporten in Pecie unterstützt. Einige Zeichen hängen vom Zielformat ab: Prüfen Sie die Exportvorschau.',
        items: [
          {
            title: 'Fußnoten',
            description:
              'Eine Marke im Text und die Anmerkung darunter, nach einer Leerzeile. Exporte nummerieren die Fußnoten für Sie.',
            snippet: 'Wie das Archiv zeigt[^1].\n\n[^1]: Stadtarchiv, Mappe 12.'
          },
          {
            title: 'Tabellen',
            description:
              'Zellen durch | getrennt und eine Zeile mit Bindestrichen unter dem Kopf. Doppelpunkte legen die Ausrichtung fest. Die Formatierungsleiste baut die Tabelle für Sie.',
            snippet:
              '| Kapitel | Wörter | Status |\n| :--- | ---: | :---: |\n| Eins | 3200 | Fertig |\n| Zwei | 1850 | Entwurf |'
          },
          {
            title: 'Checklisten',
            description:
              'Eine Liste mit [ ] oder [x] am Anfang jedes Eintrags. Nützlich für Überarbeitungen und Aufgaben.',
            snippet: '- [x] Entwurf fertig\n- [ ] Zitate prüfen\n- [ ] Laut vorlesen'
          },
          {
            title: 'Durchgestrichen, hervorgehoben und unterstrichen',
            description:
              'Zwei Tilden streichen Text durch, zwei Gleichheitszeichen heben ihn hervor. Für Unterstreichung gibt es kein Markdown-Zeichen: Pecie schreibt sie als <u>.',
            snippet: '~~entfernter Text~~\n==hervorgehobener Text==\n<u>unterstrichener Text</u>',
            rendered: false
          },
          {
            title: 'Hoch- und tiefgestellt',
            description:
              'Zwischen Zirkumflexen für hochgestellt, zwischen einfachen Tilden für tiefgestellt.',
            snippet: 'E = mc^2^\nH~2~O',
            rendered: false
          },
          {
            title: 'Code',
            description:
              'Backticks für ein kurzes Stück Code im Satz; drei Backticks in eigenen Zeilen für einen Block. Die Sprache folgt den öffnenden Backticks.',
            snippet:
              'Führen Sie zuerst `npm install` aus.\n\n```json\n{ "title": "Mein Buch" }\n```'
          },
          {
            title: 'Ein Zeichen so zeigen, wie es ist',
            description:
              'Setzen Sie einen Rückstrich vor ein Zeichen, um es anzuzeigen, statt damit zu formatieren.',
            snippet: '\\*nicht kursiv\\*\n\\# keine Überschrift'
          }
        ]
      },
      {
        title: 'Nur in Pecie',
        intro:
          'Zeichen, die Pecie dem Markdown für Links, Belege, Schriften und Zeichnungen hinzufügt.',
        items: [
          {
            title: 'Links zwischen Seiten',
            description:
              'Der Titel einer anderen Seite des Projekts in doppelten eckigen Klammern. Nach einem | können Sie andere anzuzeigende Wörter schreiben.',
            snippet: 'Siehe [[Kapitel 2]] und [[Notizen zu Quellen|meine Notizen]].',
            rendered: false
          },
          {
            title: 'Belege',
            description:
              '@ und der Schlüssel einer Quelle aus Ihrem Literaturverzeichnis, in eckigen Klammern. Exporte schreiben den Beleg im gewählten Stil.',
            snippet: 'Das ist bekannt [@smith2020, S. 12].',
            rendered: false
          },
          {
            title: 'Schrift einer Passage',
            description:
              'Die Formatierungsleiste schreibt dieses Zeichen, wenn Sie für markierte Wörter eine Schrift wählen. PDF-Exporte behalten die Schrift.',
            snippet: '[eine andere Stimme]{.font-lora}'
          },
          {
            title: 'Diagramme',
            description:
              'Ein mit mermaid gekennzeichneter Codeblock wird in Vorschau und Export zum Diagramm. Die Formatierungsleiste fügt ein fertiges Beispiel ein.',
            snippet: '```mermaid\nflowchart LR\n  Idee --> Entwurf --> Überarbeitung\n```',
            rendered: false
          }
        ]
      }
    ],
    notes: [
      'Überschriften, Listen, Links, Zitate, Fußnoten, Tabellen und Codeblöcke sehen in jedem Exportformat richtig aus.',
      'Hervorhebung, Hoch- und Tiefstellung und Checklisten hängen vom Format ab: Prüfen Sie vor dem endgültigen Export die Vorschau.'
    ]
  },
  shortcuts: {
    note: 'Unter macOS verwenden Sie Cmd, wo diese Liste Strg nennt.',
    editingTitle: 'Schreiben und Formatieren',
    structureTitle: 'Struktur und Navigation',
    labels: {
      save: 'Speichern und Sicherungspunkt anlegen',
      heading: 'Überschrift',
      bold: 'Fett',
      italic: 'Kursiv',
      underline: 'Unterstrichen',
      strikethrough: 'Durchgestrichen',
      bullets: 'Aufzählung',
      numbered: 'Nummerierte Liste',
      checklist: 'Checkliste',
      quote: 'Zitat',
      link: 'Link',
      image: 'Bild einfügen',
      citation: 'Beleg',
      footnote: 'Fußnote',
      inlineCode: 'Code im Text',
      codeBlock: 'Codeblock',
      highlight: 'Hervorheben',
      superscript: 'Hochgestellt',
      subscript: 'Tiefgestellt',
      table: 'Tabelle einfügen',
      structureMove: 'Vorheriger oder nächster Eintrag der Struktur',
      structureFirstLast: 'Erster oder letzter Eintrag',
      structureOpenClose: 'Ordner öffnen oder schließen',
      structureOpenPage: 'Ausgewählte Seite öffnen',
      structureReorder: 'Ausgewählten Eintrag verschieben',
      structureDelete: 'Ausgewählten Eintrag löschen',
      leaveFocus: 'Fokusmodus verlassen, Fenster schließen'
    },
    keyNames: {
      Ctrl: 'Strg',
      Shift: 'Umschalt',
      Alt: 'Alt',
      Home: 'Pos1',
      End: 'Ende',
      Enter: 'Eingabe',
      Delete: 'Entf',
      Escape: 'Esc'
    }
  }
}
