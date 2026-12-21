/**
 * Text that new projects are created with: binder titles, descriptions and the
 * first pages of every template, in each language Pecie speaks. Lines may hold
 * `{title}`, `{author}`, `{department|fallback}` and `{institution|fallback}`.
 */
export const PROJECT_TEMPLATE_LOCALES = ['it-IT', 'en-US', 'de-DE', 'es-ES', 'fr-FR', 'nl-NL', 'pl-PL', 'pt-PT'] as const

export type ProjectTemplateLocale = (typeof PROJECT_TEMPLATE_LOCALES)[number]

export type ProjectTemplateSheet = { heading: string; lines: string[] }

export type ProjectTemplateText = {
  hub: string
  hubDescription: string
  notes: string
  notesDescription: string
  scratchpad: string
  scratchpadDescription: string
  sources: string
  sourcesDescription: string
  uploads: string
  uploadsDescription: string
  project: string
  manuscript: string
  manuscriptDescription: string
  projectSheet: string
  projectSheetDescription: string
  openingDocument: string
  openingDocumentDescription: string
  openingDocumentLine: string
  thesisTitlePage: string
  thesisTitlePageDescription: string
  introduction: string
  paperRoot: string
  titlePage: string
  abstract: string
  body: string
  bookRoot: string
  bookTitlePage: string
  outline: string
  preface: string
  chapterOne: string
  manualRoot: string
  manualSheet: string
  manualOverview: string
  manualSetup: string
  manualProcedures: string
  manualReference: string
  journalRoot: string
  issueSheet: string
  editorial: string
  currentIssue: string
  articleOne: string
  articleTwo: string
  issueArchive: string
  articleRoot: string
  articleTitlePage: string
  headline: string
  articleBody: string
  videoRoot: string
  videoSheet: string
  videoOutline: string
  videoScript: string
  screenplayRoot: string
  screenplayTitlePage: string
  actOne: string
  sceneOne: string
  sheets: {
    blank: ProjectTemplateSheet
    thesis: ProjectTemplateSheet
    paper: ProjectTemplateSheet
    book: ProjectTemplateSheet
    article: ProjectTemplateSheet
    journal: ProjectTemplateSheet
    videoScript: ProjectTemplateSheet
    screenplay: ProjectTemplateSheet
    manual: ProjectTemplateSheet
  }
  manualOverviewSections: string[]
  manualSetupSections: string[]
  manualProceduresSections: string[]
  manualReferenceSections: string[]
  videoOutlineSections: string[]
  videoScriptSections: string[]
  sceneSections: string[]
  newChapterSections: string[]
  newNoteItems: string[]
  newSceneSections: string[]
  newDocument: string
  newFolder: string
  newDocumentSlug: string
  bibliographyTitle: string
}

const it: ProjectTemplateText = {
  hub: 'Hub di scrittura',
  hubDescription: 'Note, appunti e materiali di supporto sempre disponibili durante la scrittura.',
  notes: 'Note di lavoro',
  notesDescription: 'Annotazioni di progetto che restano fuori dall’esportazione, salvo diversa scelta.',
  scratchpad: 'Appunti rapidi',
  scratchpadDescription: 'Spazio libero per idee, promemoria e frammenti non ancora strutturati.',
  sources: 'Fonti e riferimenti',
  sourcesDescription: 'Materiali di supporto e riferimenti operativi collegati al progetto.',
  uploads: 'Documenti caricati',
  uploadsDescription: 'Contenitore per documenti e allegati locali fino a 500 MB.',
  project: 'Progetto',
  manuscript: 'Manoscritto',
  manuscriptDescription: 'Spazio iniziale vuoto da modellare secondo la tua struttura editoriale.',
  projectSheet: 'Scheda progetto',
  projectSheetDescription: 'Pagina iniziale neutra per definire obiettivo, pubblico e forma del progetto.',
  openingDocument: 'Documento iniziale',
  openingDocumentDescription: 'Pagina di partenza completamente modificabile o eliminabile.',
  openingDocumentLine: 'Inizia da qui oppure riorganizza liberamente la struttura in base al tuo modo di lavorare.',
  thesisTitlePage: 'Frontespizio',
  thesisTitlePageDescription: 'Pagina iniziale editabile con i dati della tesi.',
  introduction: 'Introduzione',
  paperRoot: 'Articolo scientifico',
  titlePage: 'Pagina titolo',
  abstract: 'Abstract',
  body: 'Corpo del testo',
  bookRoot: 'Libro / Saggio',
  bookTitlePage: 'Pagina del titolo',
  outline: 'Indice e architettura',
  preface: 'Prefazione',
  chapterOne: 'Capitolo 1',
  manualRoot: 'Manuale',
  manualSheet: 'Scheda manuale',
  manualOverview: 'Panoramica e pubblico',
  manualSetup: 'Installazione e configurazione',
  manualProcedures: 'Procedure operative',
  manualReference: 'Riferimento rapido',
  journalRoot: 'Giornale',
  issueSheet: 'Scheda numero',
  editorial: 'Editoriale',
  currentIssue: 'Numero corrente',
  articleOne: 'Articolo 1',
  articleTwo: 'Articolo 2',
  issueArchive: 'Archivio numeri',
  articleRoot: 'Articolo',
  articleTitlePage: 'Pagina titolo e crediti',
  headline: 'Titolo e abstract',
  articleBody: 'Corpo articolo',
  videoRoot: 'Copione video',
  videoSheet: 'Scheda copione video',
  videoOutline: 'Scaletta',
  videoScript: 'Copione',
  screenplayRoot: 'Sceneggiatura',
  screenplayTitlePage: 'Pagina titolo sceneggiatura',
  actOne: 'Atto I',
  sceneOne: 'Scena 1',
  sheets: {
    blank: {
      heading: 'Scheda progetto',
      lines: [
        '**Titolo progetto:** {title}',
        '**Autore:** {author}',
        '**Obiettivo editoriale:** [Descrivi cosa vuoi costruire]',
        '**Formato finale previsto:** [Libro, guida, corso, raccolta, dossier, altro]',
        '**Pubblico:** [Inserisci destinatari principali]',
        '',
        '## Come usare questo progetto',
        '- Rinomina o elimina liberamente le sezioni iniziali.',
        '- Aggiungi documenti e cartelle dalla struttura per dare forma al tuo progetto.',
        '- Usa l’hub di scrittura per note, riferimenti e materiali locali di supporto.'
      ]
    },
    thesis: {
      heading: 'Frontespizio',
      lines: [
        '**Titolo tesi:** {title}',
        '**Studente:** {author}',
        '**Relatore:** [Inserisci nome relatore]',
        '**Correlatore:** [Inserisci nome correlatore]',
        '**Corso di laurea:** [Inserisci corso]',
        '**Dipartimento:** {department|[Inserisci dipartimento]}',
        '**Ateneo / Istituzione:** {institution|[Inserisci ateneo]}',
        '**Anno accademico:** [Inserisci anno accademico]',
        '',
        '## Note operative',
        '- Personalizza i campi tra parentesi quadre prima dell’esportazione.',
        '- Mantieni questa pagina all’inizio del progetto per un frontespizio sempre pronto.'
      ]
    },
    paper: {
      heading: 'Pagina titolo',
      lines: [
        '**Titolo:** {title}',
        '**Autore principale:** {author}',
        '**Affiliazione:** {institution|[Inserisci affiliazione]}',
        '**Coautori:** [Inserisci coautori]',
        '**Autore di riferimento:** [Inserisci contatto]',
        '**Rivista / Sede:** [Inserisci sede di pubblicazione]',
        '**Parole chiave:** [Inserisci parole chiave]',
        '',
        '## Abstract breve',
        'Inserisci qui una sintesi pronta da rifinire e riusare nel documento finale.'
      ]
    },
    book: {
      heading: 'Pagina del titolo',
      lines: [
        '**Titolo opera:** {title}',
        '**Autore:** {author}',
        '**Sottotitolo:** [Inserisci sottotitolo]',
        '**Collana / Editore:** [Inserisci collana o editore]',
        '**Edizione / Revisione:** [Inserisci versione]',
        '',
        '## Nota editoriale',
        'Usa questa pagina per raccogliere i dati di apertura del volume prima della stesura definitiva.'
      ]
    },
    article: {
      heading: 'Pagina titolo e crediti',
      lines: [
        '**Titolo:** {title}',
        '**Firma:** {author}',
        '**Testata / Pubblicazione:** [Inserisci testata]',
        '**Sezione / Rubrica:** [Inserisci rubrica]',
        '**Data:** [Inserisci data]',
        '**Tag / Parole chiave:** [Inserisci tag]',
        '',
        '## Sommario editoriale',
        'Aggiungi qui il focus dell’articolo e i punti chiave da tenere visibili durante la scrittura.'
      ]
    },
    journal: {
      heading: 'Scheda numero',
      lines: [
        '**Testata:** {title}',
        '**Numero / Edizione:** [Inserisci numero]',
        '**Direttore responsabile:** [Inserisci nome]',
        '**Caporedattore:** [Inserisci nome]',
        '**Data di uscita:** [Inserisci data]',
        '**Tema del numero:** [Inserisci tema]',
        '',
        '## Piano editoriale',
        '- Editoriale',
        '- Articolo principale',
        '- Articolo secondario',
        '- Note di chiusura'
      ]
    },
    videoScript: {
      heading: 'Scheda copione video',
      lines: [
        '**Titolo progetto:** {title}',
        '**Autore:** {author}',
        '**Cliente / Brand:** [Inserisci cliente]',
        '**Regista / Produzione:** [Inserisci nome]',
        '**Formato:** [Spot, contenuto di marca, tutorial, social, documentario breve]',
        '**Durata stimata:** [Inserisci durata]',
        '**Invito all’azione:** [Inserisci invito all’azione]',
        '',
        '## Obiettivo del video',
        'Definisci in modo sintetico cosa deve ottenere il video e quale tono deve avere.'
      ]
    },
    screenplay: {
      heading: 'Pagina titolo sceneggiatura',
      lines: [
        '**Titolo:** {title}',
        '**Scritto da:** {author}',
        '**Basato su:** [Inserisci riferimento, se presente]',
        '**Genere:** [Inserisci genere]',
        '**Logline:** [Inserisci logline]',
        '**Bozza:** [Inserisci numero bozza]',
        '',
        '## Nota di sviluppo',
        'Riassumi il concept della sceneggiatura e i vincoli creativi da mantenere durante la stesura.'
      ]
    },
    manual: {
      heading: 'Scheda manuale',
      lines: [
        '**Titolo documento:** {title}',
        '**Autore / Responsabile:** {author}',
        '**Prodotto / Sistema:** [Inserisci prodotto o sistema]',
        '**Versione documento:** 0.1',
        '**Versione prodotto:** [Inserisci versione]',
        '**Pubblico principale:** [Utenti finali, operatori, team tecnico, nuovi arrivati]',
        '**Prerequisiti:** [Accessi, strumenti, ambiente, materiali richiesti]',
        '',
        '## Obiettivo del manuale',
        'Definisci cosa deve permettere di fare il manuale e quale risultato operativo deve garantire al lettore.'
      ]
    }
  },
  manualOverviewSections: ['Per chi è questo manuale', 'Cosa permette di fare', 'Vincoli, prerequisiti e confini'],
  manualSetupSections: ['Requisiti', 'Procedura di installazione', 'Verifica iniziale'],
  manualProceduresSections: ['Flusso principale', 'Procedura passo passo', 'Errori comuni e ripristino'],
  manualReferenceSections: ['Comandi, scorciatoie e parametri', 'Glossario', 'Note di manutenzione'],
  videoOutlineSections: ['Aggancio iniziale', 'Sequenza centrale', 'Chiusura e invito all’azione'],
  videoScriptSections: ['Inquadratura / Visivo', 'Voce / Dialogo', 'Grafica / Invito all’azione'],
  sceneSections: ['INT./EST. - LUOGO - TEMPO', 'Azione', 'Dialoghi', 'Chiusura'],
  newChapterSections: ['Obiettivo', 'Sviluppo', 'Chiusura'],
  newNoteItems: ['Punto chiave', 'Fonte', 'Da approfondire'],
  newSceneSections: ['Contesto', 'Azione', 'Esito'],
  newDocument: 'Nuovo documento',
  newFolder: 'Nuova cartella',
  newDocumentSlug: 'nuovo-documento',
  bibliographyTitle: 'Bibliografia'
}

const en: ProjectTemplateText = {
  hub: 'Writing hub',
  hubDescription: 'Notes, jottings and support material, always at hand while you write.',
  notes: 'Working notes',
  notesDescription: 'Lasting project notes, left out of the export by default.',
  scratchpad: 'Scratchpad',
  scratchpadDescription: 'Free space for ideas, reminders and fragments that have no shape yet.',
  sources: 'Sources and references',
  sourcesDescription: 'Support material and working references tied to the project.',
  uploads: 'Uploaded documents',
  uploadsDescription: 'Holds local documents and attachments up to 500 MB.',
  project: 'Project',
  manuscript: 'Manuscript',
  manuscriptDescription: 'An empty starting space to shape around your own editorial structure.',
  projectSheet: 'Project sheet',
  projectSheetDescription: 'A neutral first page to set the goal, audience and form of the project.',
  openingDocument: 'Opening document',
  openingDocumentDescription: 'A starting page you can edit freely or delete.',
  openingDocumentLine: 'Start here, or rearrange the binder freely to suit the way you work.',
  thesisTitlePage: 'Title page',
  thesisTitlePageDescription: 'An editable first page with the details of the thesis.',
  introduction: 'Introduction',
  paperRoot: 'Paper',
  titlePage: 'Title page',
  abstract: 'Abstract',
  body: 'Body',
  bookRoot: 'Book / Essay',
  bookTitlePage: 'Title page',
  outline: 'Outline and architecture',
  preface: 'Preface',
  chapterOne: 'Chapter 1',
  manualRoot: 'Manual',
  manualSheet: 'Manual sheet',
  manualOverview: 'Overview and audience',
  manualSetup: 'Installation and setup',
  manualProcedures: 'Operating procedures',
  manualReference: 'Quick reference',
  journalRoot: 'Journal',
  issueSheet: 'Issue sheet',
  editorial: 'Editorial',
  currentIssue: 'Current issue',
  articleOne: 'Article 1',
  articleTwo: 'Article 2',
  issueArchive: 'Issue archive',
  articleRoot: 'Article',
  articleTitlePage: 'Title and credits page',
  headline: 'Headline and abstract',
  articleBody: 'Article body',
  videoRoot: 'Video script',
  videoSheet: 'Video script sheet',
  videoOutline: 'Outline',
  videoScript: 'Script',
  screenplayRoot: 'Screenplay',
  screenplayTitlePage: 'Screenplay title page',
  actOne: 'Act I',
  sceneOne: 'Scene 1',
  sheets: {
    blank: {
      heading: 'Project sheet',
      lines: [
        '**Project title:** {title}',
        '**Author:** {author}',
        '**Editorial goal:** [Describe what you want to build]',
        '**Planned final format:** [Book, guide, course, collection, dossier, other]',
        '**Audience:** [Enter the main readers]',
        '',
        '## How to use this project',
        '- Rename or delete the starting sections as you like.',
        '- Add documents and folders from the binder to build your editorial structure.',
        '- Use the writing hub for notes, references and local support material.'
      ]
    },
    thesis: {
      heading: 'Title page',
      lines: [
        '**Thesis title:** {title}',
        '**Student:** {author}',
        '**Supervisor:** [Enter the supervisor’s name]',
        '**Co-supervisor:** [Enter the co-supervisor’s name]',
        '**Degree programme:** [Enter the programme]',
        '**Department:** {department|[Enter the department]}',
        '**University / Institution:** {institution|[Enter the university]}',
        '**Academic year:** [Enter the academic year]',
        '',
        '## Working notes',
        '- Fill in the fields in square brackets before exporting.',
        '- Keep this page at the start of the project so the title page is always ready.'
      ]
    },
    paper: {
      heading: 'Title page',
      lines: [
        '**Title:** {title}',
        '**Lead author:** {author}',
        '**Affiliation:** {institution|[Enter the affiliation]}',
        '**Co-authors:** [Enter the co-authors]',
        '**Corresponding author:** [Enter the contact]',
        '**Journal / Venue:** [Enter the venue]',
        '**Keywords:** [Enter the keywords]',
        '',
        '## Short abstract',
        'Write a summary here to refine and reuse in the final document.'
      ]
    },
    book: {
      heading: 'Title page',
      lines: [
        '**Title of the work:** {title}',
        '**Author:** {author}',
        '**Subtitle:** [Enter the subtitle]',
        '**Series / Publisher:** [Enter the series or publisher]',
        '**Edition / Revision:** [Enter the version]',
        '',
        '## Editorial note',
        'Use this page to gather the opening details of the book before the final draft.'
      ]
    },
    article: {
      heading: 'Title and credits page',
      lines: [
        '**Title:** {title}',
        '**Byline:** {author}',
        '**Publication:** [Enter the publication]',
        '**Section / Column:** [Enter the column]',
        '**Date:** [Enter the date]',
        '**Tags / Keywords:** [Enter the tags]',
        '',
        '## Editorial summary',
        'Add the focus of the article here and the key points to keep in sight while you write.'
      ]
    },
    journal: {
      heading: 'Issue sheet',
      lines: [
        '**Publication:** {title}',
        '**Issue / Edition:** [Enter the issue number]',
        '**Editor-in-chief:** [Enter the name]',
        '**Managing editor:** [Enter the name]',
        '**Release date:** [Enter the date]',
        '**Theme of the issue:** [Enter the theme]',
        '',
        '## Editorial plan',
        '- Editorial',
        '- Lead article',
        '- Secondary article',
        '- Closing notes'
      ]
    },
    videoScript: {
      heading: 'Video script sheet',
      lines: [
        '**Project title:** {title}',
        '**Author:** {author}',
        '**Client / Brand:** [Enter the client]',
        '**Director / Producer:** [Enter the name]',
        '**Format:** [Spot, branded content, tutorial, social, short documentary]',
        '**Estimated length:** [Enter the length]',
        '**Call to action:** [Enter the call to action]',
        '',
        '## Goal of the video',
        'State briefly what the video must achieve and what tone it should have.'
      ]
    },
    screenplay: {
      heading: 'Screenplay title page',
      lines: [
        '**Title:** {title}',
        '**Written by:** {author}',
        '**Based on:** [Enter the source, if any]',
        '**Genre:** [Enter the genre]',
        '**Logline:** [Enter the logline]',
        '**Draft:** [Enter the draft number]',
        '',
        '## Development note',
        'Sum up the concept of the screenplay and the creative limits to keep while drafting.'
      ]
    },
    manual: {
      heading: 'Manual sheet',
      lines: [
        '**Document title:** {title}',
        '**Author / Owner:** {author}',
        '**Product / System:** [Enter the product or system]',
        '**Document version:** 0.1',
        '**Product version:** [Enter the version]',
        '**Main audience:** [End users, operators, technical team, onboarding]',
        '**Prerequisites:** [Access, tools, environment, required material]',
        '',
        '## Goal of the manual',
        'State what the manual must let readers do and which practical result it must guarantee.'
      ]
    }
  },
  manualOverviewSections: ['Who this manual is for', 'What it lets you do', 'Limits, prerequisites and scope'],
  manualSetupSections: ['Requirements', 'Installation steps', 'First check'],
  manualProceduresSections: ['Main flow', 'Step-by-step procedure', 'Common errors and recovery'],
  manualReferenceSections: ['Commands, shortcuts and parameters', 'Glossary', 'Maintenance notes'],
  videoOutlineSections: ['Opening hook', 'Central sequence', 'Closing and call to action'],
  videoScriptSections: ['Shot / Visual', 'Voice / Dialogue', 'Graphics / Call to action'],
  sceneSections: ['INT./EXT. - PLACE - TIME', 'Action', 'Dialogue', 'Closing'],
  newChapterSections: ['Goal', 'Development', 'Closing'],
  newNoteItems: ['Key point', 'Source', 'To explore'],
  newSceneSections: ['Context', 'Action', 'Outcome'],
  newDocument: 'New document',
  newFolder: 'New folder',
  newDocumentSlug: 'new-document',
  bibliographyTitle: 'References'
}

const de: ProjectTemplateText = {
  hub: 'Schreibbereich',
  hubDescription: 'Notizen, Stichpunkte und Arbeitsmaterial, beim Schreiben immer zur Hand.',
  notes: 'Arbeitsnotizen',
  notesDescription: 'Dauerhafte Projektnotizen, standardmäßig nicht im Export.',
  scratchpad: 'Schmierzettel',
  scratchpadDescription: 'Freier Platz für Ideen, Erinnerungen und noch ungeordnete Bruchstücke.',
  sources: 'Quellen und Verweise',
  sourcesDescription: 'Arbeitsmaterial und Verweise, die zum Projekt gehören.',
  uploads: 'Hochgeladene Dokumente',
  uploadsDescription: 'Ablage für lokale Dokumente und Anhänge bis 500 MB.',
  project: 'Projekt',
  manuscript: 'Manuskript',
  manuscriptDescription: 'Ein leerer Anfangsbereich, den Sie nach Ihrer eigenen Struktur gestalten.',
  projectSheet: 'Projektblatt',
  projectSheetDescription: 'Eine neutrale erste Seite für Ziel, Publikum und Form des Projekts.',
  openingDocument: 'Startdokument',
  openingDocumentDescription: 'Eine Startseite, die Sie frei bearbeiten oder löschen können.',
  openingDocumentLine: 'Beginnen Sie hier oder ordnen Sie den Binder frei nach Ihrer Arbeitsweise.',
  thesisTitlePage: 'Titelblatt',
  thesisTitlePageDescription: 'Eine bearbeitbare erste Seite mit den Angaben zur Arbeit.',
  introduction: 'Einleitung',
  paperRoot: 'Fachartikel',
  titlePage: 'Titelseite',
  abstract: 'Abstract',
  body: 'Haupttext',
  bookRoot: 'Buch / Essay',
  bookTitlePage: 'Titelseite',
  outline: 'Gliederung und Aufbau',
  preface: 'Vorwort',
  chapterOne: 'Kapitel 1',
  manualRoot: 'Handbuch',
  manualSheet: 'Handbuchblatt',
  manualOverview: 'Überblick und Zielgruppe',
  manualSetup: 'Installation und Einrichtung',
  manualProcedures: 'Arbeitsabläufe',
  manualReference: 'Kurzreferenz',
  journalRoot: 'Zeitschrift',
  issueSheet: 'Ausgabenblatt',
  editorial: 'Editorial',
  currentIssue: 'Aktuelle Ausgabe',
  articleOne: 'Artikel 1',
  articleTwo: 'Artikel 2',
  issueArchive: 'Archiv der Ausgaben',
  articleRoot: 'Artikel',
  articleTitlePage: 'Seite mit Titel und Angaben',
  headline: 'Titel und Abstract',
  articleBody: 'Haupttext des Artikels',
  videoRoot: 'Videoskript',
  videoSheet: 'Blatt zum Videoskript',
  videoOutline: 'Ablauf',
  videoScript: 'Skript',
  screenplayRoot: 'Drehbuch',
  screenplayTitlePage: 'Titelseite des Drehbuchs',
  actOne: 'Akt I',
  sceneOne: 'Szene 1',
  sheets: {
    blank: {
      heading: 'Projektblatt',
      lines: [
        '**Projekttitel:** {title}',
        '**Autor/in:** {author}',
        '**Redaktionelles Ziel:** [Beschreiben Sie, was entstehen soll]',
        '**Geplantes Endformat:** [Buch, Leitfaden, Kurs, Sammlung, Dossier, anderes]',
        '**Publikum:** [Hauptzielgruppe eintragen]',
        '',
        '## So nutzen Sie dieses Projekt',
        '- Benennen Sie die Anfangsabschnitte frei um oder löschen Sie sie.',
        '- Fügen Sie im Binder Dokumente und Ordner hinzu, um Ihre Struktur aufzubauen.',
        '- Nutzen Sie den Schreibbereich für Notizen, Verweise und lokales Arbeitsmaterial.'
      ]
    },
    thesis: {
      heading: 'Titelblatt',
      lines: [
        '**Titel der Arbeit:** {title}',
        '**Verfasser/in:** {author}',
        '**Erstbetreuung:** [Namen eintragen]',
        '**Zweitbetreuung:** [Namen eintragen]',
        '**Studiengang:** [Studiengang eintragen]',
        '**Fachbereich:** {department|[Fachbereich eintragen]}',
        '**Hochschule / Einrichtung:** {institution|[Hochschule eintragen]}',
        '**Semester:** [Semester eintragen]',
        '',
        '## Hinweise',
        '- Füllen Sie die Felder in eckigen Klammern vor dem Export aus.',
        '- Lassen Sie diese Seite am Anfang des Projekts, dann ist das Titelblatt immer bereit.'
      ]
    },
    paper: {
      heading: 'Titelseite',
      lines: [
        '**Titel:** {title}',
        '**Erstautor/in:** {author}',
        '**Institution:** {institution|[Institution eintragen]}',
        '**Mitautor/innen:** [Mitautor/innen eintragen]',
        '**Korrespondenz:** [Kontakt eintragen]',
        '**Zeitschrift / Konferenz:** [Publikationsort eintragen]',
        '**Schlüsselwörter:** [Schlüsselwörter eintragen]',
        '',
        '## Kurzfassung',
        'Schreiben Sie hier eine Zusammenfassung, die Sie im Enddokument überarbeiten und wiederverwenden.'
      ]
    },
    book: {
      heading: 'Titelseite',
      lines: [
        '**Titel des Werks:** {title}',
        '**Autor/in:** {author}',
        '**Untertitel:** [Untertitel eintragen]',
        '**Reihe / Verlag:** [Reihe oder Verlag eintragen]',
        '**Auflage / Fassung:** [Fassung eintragen]',
        '',
        '## Redaktionelle Notiz',
        'Sammeln Sie hier die Angaben für den Anfang des Buches, bevor Sie die Endfassung schreiben.'
      ]
    },
    article: {
      heading: 'Seite mit Titel und Angaben',
      lines: [
        '**Titel:** {title}',
        '**Autorenzeile:** {author}',
        '**Medium / Publikation:** [Medium eintragen]',
        '**Ressort / Rubrik:** [Rubrik eintragen]',
        '**Datum:** [Datum eintragen]',
        '**Tags / Schlüsselwörter:** [Tags eintragen]',
        '',
        '## Redaktionelle Zusammenfassung',
        'Halten Sie hier den Schwerpunkt des Artikels und die wichtigsten Punkte fest, die beim Schreiben sichtbar bleiben sollen.'
      ]
    },
    journal: {
      heading: 'Ausgabenblatt',
      lines: [
        '**Titel der Publikation:** {title}',
        '**Ausgabe / Nummer:** [Nummer eintragen]',
        '**Herausgeber/in:** [Namen eintragen]',
        '**Chefredaktion:** [Namen eintragen]',
        '**Erscheinungsdatum:** [Datum eintragen]',
        '**Thema der Ausgabe:** [Thema eintragen]',
        '',
        '## Redaktionsplan',
        '- Editorial',
        '- Hauptartikel',
        '- Weiterer Artikel',
        '- Schlussbemerkungen'
      ]
    },
    videoScript: {
      heading: 'Blatt zum Videoskript',
      lines: [
        '**Projekttitel:** {title}',
        '**Autor/in:** {author}',
        '**Kunde / Marke:** [Kunden eintragen]',
        '**Regie / Produktion:** [Namen eintragen]',
        '**Format:** [Spot, Markeninhalt, Tutorial, Social Media, kurze Doku]',
        '**Geplante Länge:** [Länge eintragen]',
        '**Handlungsaufforderung:** [Handlungsaufforderung eintragen]',
        '',
        '## Ziel des Videos',
        'Beschreiben Sie kurz, was das Video erreichen soll und welchen Ton es braucht.'
      ]
    },
    screenplay: {
      heading: 'Titelseite des Drehbuchs',
      lines: [
        '**Titel:** {title}',
        '**Geschrieben von:** {author}',
        '**Nach einer Vorlage von:** [Vorlage eintragen, falls vorhanden]',
        '**Genre:** [Genre eintragen]',
        '**Logline:** [Logline eintragen]',
        '**Fassung:** [Nummer der Fassung eintragen]',
        '',
        '## Entwicklungsnotiz',
        'Fassen Sie das Konzept des Drehbuchs und die kreativen Vorgaben zusammen, die beim Schreiben gelten.'
      ]
    },
    manual: {
      heading: 'Handbuchblatt',
      lines: [
        '**Dokumenttitel:** {title}',
        '**Autor/in / Verantwortlich:** {author}',
        '**Produkt / System:** [Produkt oder System eintragen]',
        '**Dokumentversion:** 0.1',
        '**Produktversion:** [Version eintragen]',
        '**Hauptzielgruppe:** [Endnutzer, Bedienpersonal, technisches Team, Einarbeitung]',
        '**Voraussetzungen:** [Zugänge, Werkzeuge, Umgebung, nötiges Material]',
        '',
        '## Ziel des Handbuchs',
        'Legen Sie fest, was das Handbuch ermöglichen soll und welches praktische Ergebnis es den Lesenden sichert.'
      ]
    }
  },
  manualOverviewSections: ['Für wen dieses Handbuch ist', 'Was es ermöglicht', 'Grenzen, Voraussetzungen und Umfang'],
  manualSetupSections: ['Anforderungen', 'Installationsschritte', 'Erste Prüfung'],
  manualProceduresSections: ['Hauptablauf', 'Schritt für Schritt', 'Häufige Fehler und Wiederherstellung'],
  manualReferenceSections: ['Befehle, Tastenkürzel und Parameter', 'Glossar', 'Hinweise zur Pflege'],
  videoOutlineSections: ['Einstieg', 'Mittelteil', 'Abschluss und Handlungsaufforderung'],
  videoScriptSections: ['Einstellung / Bild', 'Sprecher / Dialog', 'Grafik / Handlungsaufforderung'],
  sceneSections: ['INNEN/AUSSEN - ORT - ZEIT', 'Handlung', 'Dialog', 'Abschluss'],
  newChapterSections: ['Ziel', 'Entwicklung', 'Abschluss'],
  newNoteItems: ['Kernpunkt', 'Quelle', 'Zu vertiefen'],
  newSceneSections: ['Kontext', 'Handlung', 'Ergebnis'],
  newDocument: 'Neues Dokument',
  newFolder: 'Neuer Ordner',
  newDocumentSlug: 'neues-dokument',
  bibliographyTitle: 'Literaturverzeichnis'
}

const es: ProjectTemplateText = {
  hub: 'Espacio de escritura',
  hubDescription: 'Notas, apuntes y material de apoyo, siempre a mano mientras escribes.',
  notes: 'Notas de trabajo',
  notesDescription: 'Notas permanentes del proyecto, fuera de la exportación por defecto.',
  scratchpad: 'Apuntes rápidos',
  scratchpadDescription: 'Espacio libre para ideas, recordatorios y fragmentos aún sin forma.',
  sources: 'Fuentes y referencias',
  sourcesDescription: 'Material de apoyo y referencias de trabajo vinculadas al proyecto.',
  uploads: 'Documentos subidos',
  uploadsDescription: 'Contenedor de documentos y adjuntos locales de hasta 500 MB.',
  project: 'Proyecto',
  manuscript: 'Manuscrito',
  manuscriptDescription: 'Un espacio inicial vacío para darle la forma de tu estructura editorial.',
  projectSheet: 'Ficha del proyecto',
  projectSheetDescription: 'Una primera página neutra para definir objetivo, público y forma del proyecto.',
  openingDocument: 'Documento inicial',
  openingDocumentDescription: 'Una página de partida que puedes editar libremente o eliminar.',
  openingDocumentLine: 'Empieza aquí o reorganiza el binder libremente según tu forma de trabajar.',
  thesisTitlePage: 'Portada',
  thesisTitlePageDescription: 'Una primera página editable con los datos de la tesis.',
  introduction: 'Introducción',
  paperRoot: 'Artículo científico',
  titlePage: 'Portada',
  abstract: 'Resumen',
  body: 'Cuerpo',
  bookRoot: 'Libro / Ensayo',
  bookTitlePage: 'Portada',
  outline: 'Índice y arquitectura',
  preface: 'Prefacio',
  chapterOne: 'Capítulo 1',
  manualRoot: 'Manual',
  manualSheet: 'Ficha del manual',
  manualOverview: 'Visión general y público',
  manualSetup: 'Instalación y configuración',
  manualProcedures: 'Procedimientos',
  manualReference: 'Referencia rápida',
  journalRoot: 'Revista',
  issueSheet: 'Ficha del número',
  editorial: 'Editorial',
  currentIssue: 'Número actual',
  articleOne: 'Artículo 1',
  articleTwo: 'Artículo 2',
  issueArchive: 'Archivo de números',
  articleRoot: 'Artículo',
  articleTitlePage: 'Página de título y créditos',
  headline: 'Título y resumen',
  articleBody: 'Cuerpo del artículo',
  videoRoot: 'Guion de vídeo',
  videoSheet: 'Ficha del guion de vídeo',
  videoOutline: 'Escaleta',
  videoScript: 'Guion',
  screenplayRoot: 'Guion de cine',
  screenplayTitlePage: 'Portada del guion',
  actOne: 'Acto I',
  sceneOne: 'Escena 1',
  sheets: {
    blank: {
      heading: 'Ficha del proyecto',
      lines: [
        '**Título del proyecto:** {title}',
        '**Autor:** {author}',
        '**Objetivo editorial:** [Describe lo que quieres construir]',
        '**Formato final previsto:** [Libro, guía, curso, recopilación, dosier, otro]',
        '**Público:** [Indica los destinatarios principales]',
        '',
        '## Cómo usar este proyecto',
        '- Cambia el nombre de las secciones iniciales o elimínalas libremente.',
        '- Añade documentos y carpetas desde el binder para construir tu estructura editorial.',
        '- Usa el espacio de escritura para notas, referencias y material local de apoyo.'
      ]
    },
    thesis: {
      heading: 'Portada',
      lines: [
        '**Título de la tesis:** {title}',
        '**Estudiante:** {author}',
        '**Director/a:** [Indica el nombre del director o directora]',
        '**Codirector/a:** [Indica el nombre del codirector o codirectora]',
        '**Titulación:** [Indica la titulación]',
        '**Departamento:** {department|[Indica el departamento]}',
        '**Universidad / Institución:** {institution|[Indica la universidad]}',
        '**Curso académico:** [Indica el curso académico]',
        '',
        '## Notas de trabajo',
        '- Completa los campos entre corchetes antes de exportar.',
        '- Mantén esta página al principio del proyecto para tener la portada siempre lista.'
      ]
    },
    paper: {
      heading: 'Portada',
      lines: [
        '**Título:** {title}',
        '**Autor principal:** {author}',
        '**Afiliación:** {institution|[Indica la afiliación]}',
        '**Coautores:** [Indica los coautores]',
        '**Autor de correspondencia:** [Indica el contacto]',
        '**Revista / Congreso:** [Indica dónde se publica]',
        '**Palabras clave:** [Indica las palabras clave]',
        '',
        '## Resumen breve',
        'Escribe aquí un resumen para pulirlo y reutilizarlo en el documento final.'
      ]
    },
    book: {
      heading: 'Portada',
      lines: [
        '**Título de la obra:** {title}',
        '**Autor:** {author}',
        '**Subtítulo:** [Indica el subtítulo]',
        '**Colección / Editorial:** [Indica la colección o la editorial]',
        '**Edición / Revisión:** [Indica la versión]',
        '',
        '## Nota editorial',
        'Usa esta página para reunir los datos de apertura del libro antes de la versión definitiva.'
      ]
    },
    article: {
      heading: 'Página de título y créditos',
      lines: [
        '**Título:** {title}',
        '**Firma:** {author}',
        '**Medio / Publicación:** [Indica el medio]',
        '**Sección:** [Indica la sección]',
        '**Fecha:** [Indica la fecha]',
        '**Etiquetas / Palabras clave:** [Indica las etiquetas]',
        '',
        '## Resumen editorial',
        'Añade aquí el enfoque del artículo y los puntos clave que quieres tener a la vista mientras escribes.'
      ]
    },
    journal: {
      heading: 'Ficha del número',
      lines: [
        '**Cabecera:** {title}',
        '**Número / Edición:** [Indica el número]',
        '**Director/a:** [Indica el nombre]',
        '**Redactor/a jefe:** [Indica el nombre]',
        '**Fecha de salida:** [Indica la fecha]',
        '**Tema del número:** [Indica el tema]',
        '',
        '## Plan editorial',
        '- Editorial',
        '- Artículo principal',
        '- Artículo secundario',
        '- Notas de cierre'
      ]
    },
    videoScript: {
      heading: 'Ficha del guion de vídeo',
      lines: [
        '**Título del proyecto:** {title}',
        '**Autor:** {author}',
        '**Cliente / Marca:** [Indica el cliente]',
        '**Dirección / Producción:** [Indica el nombre]',
        '**Formato:** [Anuncio, contenido de marca, tutorial, redes sociales, documental breve]',
        '**Duración prevista:** [Indica la duración]',
        '**Llamada a la acción:** [Indica la llamada a la acción]',
        '',
        '## Objetivo del vídeo',
        'Define en pocas palabras qué debe lograr el vídeo y qué tono debe tener.'
      ]
    },
    screenplay: {
      heading: 'Portada del guion',
      lines: [
        '**Título:** {title}',
        '**Escrito por:** {author}',
        '**Basado en:** [Indica la obra de origen, si la hay]',
        '**Género:** [Indica el género]',
        '**Logline:** [Indica la logline]',
        '**Versión:** [Indica el número de versión]',
        '',
        '## Nota de desarrollo',
        'Resume el concepto del guion y los límites creativos que deben mantenerse durante la escritura.'
      ]
    },
    manual: {
      heading: 'Ficha del manual',
      lines: [
        '**Título del documento:** {title}',
        '**Autor / Responsable:** {author}',
        '**Producto / Sistema:** [Indica el producto o sistema]',
        '**Versión del documento:** 0.1',
        '**Versión del producto:** [Indica la versión]',
        '**Público principal:** [Usuarios finales, operadores, equipo técnico, incorporación]',
        '**Requisitos previos:** [Accesos, herramientas, entorno, materiales necesarios]',
        '',
        '## Objetivo del manual',
        'Define qué debe permitir hacer el manual y qué resultado práctico debe garantizar a quien lo lea.'
      ]
    }
  },
  manualOverviewSections: ['A quién va dirigido este manual', 'Qué permite hacer', 'Límites, requisitos y alcance'],
  manualSetupSections: ['Requisitos', 'Pasos de instalación', 'Comprobación inicial'],
  manualProceduresSections: ['Flujo principal', 'Procedimiento paso a paso', 'Errores frecuentes y recuperación'],
  manualReferenceSections: ['Comandos, atajos y parámetros', 'Glosario', 'Notas de mantenimiento'],
  videoOutlineSections: ['Gancho inicial', 'Secuencia central', 'Cierre y llamada a la acción'],
  videoScriptSections: ['Plano / Imagen', 'Voz / Diálogo', 'Grafismo / Llamada a la acción'],
  sceneSections: ['INT./EXT. - LUGAR - MOMENTO', 'Acción', 'Diálogos', 'Cierre'],
  newChapterSections: ['Objetivo', 'Desarrollo', 'Cierre'],
  newNoteItems: ['Punto clave', 'Fuente', 'Por profundizar'],
  newSceneSections: ['Contexto', 'Acción', 'Resultado'],
  newDocument: 'Nuevo documento',
  newFolder: 'Nueva carpeta',
  newDocumentSlug: 'nuevo-documento',
  bibliographyTitle: 'Bibliografía'
}

const fr: ProjectTemplateText = {
  hub: 'Espace d’écriture',
  hubDescription: 'Notes, brouillons et documents d’appui, toujours à portée de main pendant l’écriture.',
  notes: 'Notes de travail',
  notesDescription: 'Notes durables du projet, exclues de l’export par défaut.',
  scratchpad: 'Brouillon',
  scratchpadDescription: 'Espace libre pour les idées, les rappels et les fragments encore sans forme.',
  sources: 'Sources et références',
  sourcesDescription: 'Documents d’appui et références de travail liés au projet.',
  uploads: 'Documents importés',
  uploadsDescription: 'Contient les documents et pièces jointes locaux jusqu’à 500 Mo.',
  project: 'Projet',
  manuscript: 'Manuscrit',
  manuscriptDescription: 'Un espace de départ vide à façonner selon votre propre structure éditoriale.',
  projectSheet: 'Fiche du projet',
  projectSheetDescription: 'Une première page neutre pour définir l’objectif, le public et la forme du projet.',
  openingDocument: 'Document de départ',
  openingDocumentDescription: 'Une page de départ à modifier librement ou à supprimer.',
  openingDocumentLine: 'Commencez ici, ou réorganisez librement le binder selon votre façon de travailler.',
  thesisTitlePage: 'Page de titre',
  thesisTitlePageDescription: 'Une première page modifiable avec les informations de la thèse.',
  introduction: 'Introduction',
  paperRoot: 'Article scientifique',
  titlePage: 'Page de titre',
  abstract: 'Résumé',
  body: 'Corps du texte',
  bookRoot: 'Livre / Essai',
  bookTitlePage: 'Page de titre',
  outline: 'Plan et architecture',
  preface: 'Préface',
  chapterOne: 'Chapitre 1',
  manualRoot: 'Manuel',
  manualSheet: 'Fiche du manuel',
  manualOverview: 'Présentation et public',
  manualSetup: 'Installation et configuration',
  manualProcedures: 'Procédures',
  manualReference: 'Aide-mémoire',
  journalRoot: 'Journal',
  issueSheet: 'Fiche du numéro',
  editorial: 'Éditorial',
  currentIssue: 'Numéro en cours',
  articleOne: 'Article 1',
  articleTwo: 'Article 2',
  issueArchive: 'Archives des numéros',
  articleRoot: 'Article',
  articleTitlePage: 'Page de titre et crédits',
  headline: 'Titre et chapeau',
  articleBody: 'Corps de l’article',
  videoRoot: 'Script vidéo',
  videoSheet: 'Fiche du script vidéo',
  videoOutline: 'Conducteur',
  videoScript: 'Script',
  screenplayRoot: 'Scénario',
  screenplayTitlePage: 'Page de titre du scénario',
  actOne: 'Acte I',
  sceneOne: 'Scène 1',
  sheets: {
    blank: {
      heading: 'Fiche du projet',
      lines: [
        '**Titre du projet :** {title}',
        '**Auteur :** {author}',
        '**Objectif éditorial :** [Décrivez ce que vous voulez construire]',
        '**Format final prévu :** [Livre, guide, cours, recueil, dossier, autre]',
        '**Public :** [Indiquez les principaux destinataires]',
        '',
        '## Comment utiliser ce projet',
        '- Renommez ou supprimez librement les sections de départ.',
        '- Ajoutez des documents et des dossiers depuis le binder pour bâtir votre structure éditoriale.',
        '- Utilisez l’espace d’écriture pour les notes, les références et les documents d’appui locaux.'
      ]
    },
    thesis: {
      heading: 'Page de titre',
      lines: [
        '**Titre de la thèse :** {title}',
        '**Étudiant·e :** {author}',
        '**Direction :** [Indiquez le nom de la directrice ou du directeur]',
        '**Codirection :** [Indiquez le nom de la codirectrice ou du codirecteur]',
        '**Formation :** [Indiquez la formation]',
        '**Département :** {department|[Indiquez le département]}',
        '**Université / Établissement :** {institution|[Indiquez l’université]}',
        '**Année universitaire :** [Indiquez l’année universitaire]',
        '',
        '## Notes de travail',
        '- Complétez les champs entre crochets avant l’export.',
        '- Gardez cette page au début du projet pour que la page de titre soit toujours prête.'
      ]
    },
    paper: {
      heading: 'Page de titre',
      lines: [
        '**Titre :** {title}',
        '**Auteur principal :** {author}',
        '**Affiliation :** {institution|[Indiquez l’affiliation]}',
        '**Coauteurs :** [Indiquez les coauteurs]',
        '**Auteur correspondant :** [Indiquez le contact]',
        '**Revue / Conférence :** [Indiquez le lieu de publication]',
        '**Mots-clés :** [Indiquez les mots-clés]',
        '',
        '## Résumé court',
        'Rédigez ici un résumé à affiner et à réutiliser dans le document final.'
      ]
    },
    book: {
      heading: 'Page de titre',
      lines: [
        '**Titre de l’œuvre :** {title}',
        '**Auteur :** {author}',
        '**Sous-titre :** [Indiquez le sous-titre]',
        '**Collection / Éditeur :** [Indiquez la collection ou l’éditeur]',
        '**Édition / Révision :** [Indiquez la version]',
        '',
        '## Note éditoriale',
        'Utilisez cette page pour réunir les informations d’ouverture du livre avant la version définitive.'
      ]
    },
    article: {
      heading: 'Page de titre et crédits',
      lines: [
        '**Titre :** {title}',
        '**Signature :** {author}',
        '**Publication :** [Indiquez la publication]',
        '**Rubrique :** [Indiquez la rubrique]',
        '**Date :** [Indiquez la date]',
        '**Étiquettes / Mots-clés :** [Indiquez les étiquettes]',
        '',
        '## Résumé éditorial',
        'Ajoutez ici l’angle de l’article et les points clés à garder en vue pendant l’écriture.'
      ]
    },
    journal: {
      heading: 'Fiche du numéro',
      lines: [
        '**Titre de la publication :** {title}',
        '**Numéro / Édition :** [Indiquez le numéro]',
        '**Directeur·rice de la publication :** [Indiquez le nom]',
        '**Rédacteur·rice en chef :** [Indiquez le nom]',
        '**Date de parution :** [Indiquez la date]',
        '**Thème du numéro :** [Indiquez le thème]',
        '',
        '## Plan éditorial',
        '- Éditorial',
        '- Article principal',
        '- Article secondaire',
        '- Notes de clôture'
      ]
    },
    videoScript: {
      heading: 'Fiche du script vidéo',
      lines: [
        '**Titre du projet :** {title}',
        '**Auteur :** {author}',
        '**Client / Marque :** [Indiquez le client]',
        '**Réalisation / Production :** [Indiquez le nom]',
        '**Format :** [Spot, contenu de marque, tutoriel, réseaux sociaux, court documentaire]',
        '**Durée estimée :** [Indiquez la durée]',
        '**Appel à l’action :** [Indiquez l’appel à l’action]',
        '',
        '## Objectif de la vidéo',
        'Définissez en quelques mots ce que la vidéo doit obtenir et le ton qu’elle doit adopter.'
      ]
    },
    screenplay: {
      heading: 'Page de titre du scénario',
      lines: [
        '**Titre :** {title}',
        '**Écrit par :** {author}',
        '**D’après :** [Indiquez l’œuvre d’origine, le cas échéant]',
        '**Genre :** [Indiquez le genre]',
        '**Pitch :** [Indiquez le pitch]',
        '**Version :** [Indiquez le numéro de version]',
        '',
        '## Note de développement',
        'Résumez le concept du scénario et les contraintes créatives à respecter pendant l’écriture.'
      ]
    },
    manual: {
      heading: 'Fiche du manuel',
      lines: [
        '**Titre du document :** {title}',
        '**Auteur / Responsable :** {author}',
        '**Produit / Système :** [Indiquez le produit ou le système]',
        '**Version du document :** 0.1',
        '**Version du produit :** [Indiquez la version]',
        '**Public principal :** [Utilisateurs finaux, opérateurs, équipe technique, intégration]',
        '**Prérequis :** [Accès, outils, environnement, matériel nécessaire]',
        '',
        '## Objectif du manuel',
        'Définissez ce que le manuel doit permettre de faire et le résultat pratique qu’il doit garantir au lecteur.'
      ]
    }
  },
  manualOverviewSections: ['À qui s’adresse ce manuel', 'Ce qu’il permet de faire', 'Limites, prérequis et périmètre'],
  manualSetupSections: ['Configuration requise', 'Étapes d’installation', 'Première vérification'],
  manualProceduresSections: ['Déroulé principal', 'Procédure pas à pas', 'Erreurs courantes et reprise'],
  manualReferenceSections: ['Commandes, raccourcis et paramètres', 'Glossaire', 'Notes de maintenance'],
  videoOutlineSections: ['Accroche', 'Séquence centrale', 'Conclusion et appel à l’action'],
  videoScriptSections: ['Plan / Image', 'Voix / Dialogue', 'Habillage / Appel à l’action'],
  sceneSections: ['INT./EXT. - LIEU - MOMENT', 'Action', 'Dialogues', 'Conclusion'],
  newChapterSections: ['Objectif', 'Développement', 'Conclusion'],
  newNoteItems: ['Point clé', 'Source', 'À approfondir'],
  newSceneSections: ['Contexte', 'Action', 'Issue'],
  newDocument: 'Nouveau document',
  newFolder: 'Nouveau dossier',
  newDocumentSlug: 'nouveau-document',
  bibliographyTitle: 'Bibliographie'
}

const nl: ProjectTemplateText = {
  hub: 'Schrijfhub',
  hubDescription: 'Notities, aantekeningen en ondersteunend materiaal, altijd bij de hand tijdens het schrijven.',
  notes: 'Werknotities',
  notesDescription: 'Blijvende projectnotities, standaard buiten de export.',
  scratchpad: 'Kladblok',
  scratchpadDescription: 'Vrije ruimte voor ideeën, geheugensteuntjes en fragmenten die nog geen vorm hebben.',
  sources: 'Bronnen en verwijzingen',
  sourcesDescription: 'Ondersteunend materiaal en werkverwijzingen die bij het project horen.',
  uploads: 'Geüploade documenten',
  uploadsDescription: 'Bewaarplek voor lokale documenten en bijlagen tot 500 MB.',
  project: 'Project',
  manuscript: 'Manuscript',
  manuscriptDescription: 'Een lege beginruimte die je vormgeeft naar je eigen redactionele structuur.',
  projectSheet: 'Projectblad',
  projectSheetDescription: 'Een neutrale eerste pagina om doel, publiek en vorm van het project vast te leggen.',
  openingDocument: 'Begindocument',
  openingDocumentDescription: 'Een startpagina die je vrij kunt bewerken of verwijderen.',
  openingDocumentLine: 'Begin hier, of deel de binder vrij in zoals jij het liefst werkt.',
  thesisTitlePage: 'Titelpagina',
  thesisTitlePageDescription: 'Een bewerkbare eerste pagina met de gegevens van de scriptie.',
  introduction: 'Inleiding',
  paperRoot: 'Paper',
  titlePage: 'Titelpagina',
  abstract: 'Samenvatting',
  body: 'Hoofdtekst',
  bookRoot: 'Boek / essay',
  bookTitlePage: 'Titelpagina',
  outline: 'Inhoud en opbouw',
  preface: 'Voorwoord',
  chapterOne: 'Hoofdstuk 1',
  manualRoot: 'Handleiding',
  manualSheet: 'Blad van de handleiding',
  manualOverview: 'Overzicht en doelgroep',
  manualSetup: 'Installatie en instellingen',
  manualProcedures: 'Werkwijzen',
  manualReference: 'Snelle naslag',
  journalRoot: 'Tijdschrift',
  issueSheet: 'Blad van het nummer',
  editorial: 'Redactioneel',
  currentIssue: 'Huidig nummer',
  articleOne: 'Artikel 1',
  articleTwo: 'Artikel 2',
  issueArchive: 'Archief van nummers',
  articleRoot: 'Artikel',
  articleTitlePage: 'Pagina met titel en credits',
  headline: 'Kop en samenvatting',
  articleBody: 'Hoofdtekst van het artikel',
  videoRoot: 'Videoscript',
  videoSheet: 'Blad van het videoscript',
  videoOutline: 'Opzet',
  videoScript: 'Script',
  screenplayRoot: 'Scenario',
  screenplayTitlePage: 'Titelpagina van het scenario',
  actOne: 'Bedrijf I',
  sceneOne: 'Scène 1',
  sheets: {
    blank: {
      heading: 'Projectblad',
      lines: [
        '**Projecttitel:** {title}',
        '**Auteur:** {author}',
        '**Redactioneel doel:** [Beschrijf wat je wilt maken]',
        '**Beoogd eindformaat:** [Boek, gids, cursus, bundel, dossier, anders]',
        '**Publiek:** [Vul de belangrijkste lezers in]',
        '',
        '## Zo gebruik je dit project',
        '- Geef de beginsecties vrij een andere naam of verwijder ze.',
        '- Voeg documenten en mappen toe vanuit de binder om je structuur op te bouwen.',
        '- Gebruik de schrijfhub voor notities, verwijzingen en lokaal ondersteunend materiaal.'
      ]
    },
    thesis: {
      heading: 'Titelpagina',
      lines: [
        '**Titel van de scriptie:** {title}',
        '**Student:** {author}',
        '**Begeleider:** [Vul de naam van de begeleider in]',
        '**Tweede begeleider:** [Vul de naam van de tweede begeleider in]',
        '**Opleiding:** [Vul de opleiding in]',
        '**Faculteit / Afdeling:** {department|[Vul de afdeling in]}',
        '**Universiteit / Instelling:** {institution|[Vul de universiteit in]}',
        '**Academisch jaar:** [Vul het academisch jaar in]',
        '',
        '## Werknotities',
        '- Vul de velden tussen vierkante haken in voordat je exporteert.',
        '- Houd deze pagina aan het begin van het project, dan is de titelpagina altijd klaar.'
      ]
    },
    paper: {
      heading: 'Titelpagina',
      lines: [
        '**Titel:** {title}',
        '**Eerste auteur:** {author}',
        '**Affiliatie:** {institution|[Vul de affiliatie in]}',
        '**Coauteurs:** [Vul de coauteurs in]',
        '**Corresponderende auteur:** [Vul het contact in]',
        '**Tijdschrift / Congres:** [Vul de plaats van publicatie in]',
        '**Trefwoorden:** [Vul de trefwoorden in]',
        '',
        '## Korte samenvatting',
        'Schrijf hier een samenvatting om te verfijnen en te hergebruiken in het einddocument.'
      ]
    },
    book: {
      heading: 'Titelpagina',
      lines: [
        '**Titel van het werk:** {title}',
        '**Auteur:** {author}',
        '**Ondertitel:** [Vul de ondertitel in]',
        '**Reeks / Uitgeverij:** [Vul de reeks of uitgeverij in]',
        '**Druk / Versie:** [Vul de versie in]',
        '',
        '## Redactionele notitie',
        'Verzamel op deze pagina de gegevens voor het begin van het boek voordat je de definitieve versie schrijft.'
      ]
    },
    article: {
      heading: 'Pagina met titel en credits',
      lines: [
        '**Titel:** {title}',
        '**Naamregel:** {author}',
        '**Medium / Publicatie:** [Vul het medium in]',
        '**Rubriek:** [Vul de rubriek in]',
        '**Datum:** [Vul de datum in]',
        '**Tags / Trefwoorden:** [Vul de tags in]',
        '',
        '## Redactionele samenvatting',
        'Zet hier de invalshoek van het artikel en de kernpunten die je tijdens het schrijven in beeld wilt houden.'
      ]
    },
    journal: {
      heading: 'Blad van het nummer',
      lines: [
        '**Titel van de publicatie:** {title}',
        '**Nummer / Editie:** [Vul het nummer in]',
        '**Hoofdredacteur:** [Vul de naam in]',
        '**Eindredacteur:** [Vul de naam in]',
        '**Verschijningsdatum:** [Vul de datum in]',
        '**Thema van het nummer:** [Vul het thema in]',
        '',
        '## Redactieplan',
        '- Redactioneel',
        '- Hoofdartikel',
        '- Tweede artikel',
        '- Slotnotities'
      ]
    },
    videoScript: {
      heading: 'Blad van het videoscript',
      lines: [
        '**Projecttitel:** {title}',
        '**Auteur:** {author}',
        '**Klant / Merk:** [Vul de klant in]',
        '**Regie / Productie:** [Vul de naam in]',
        '**Formaat:** [Spot, merkcontent, tutorial, sociale media, korte documentaire]',
        '**Geschatte duur:** [Vul de duur in]',
        '**Oproep tot actie:** [Vul de oproep tot actie in]',
        '',
        '## Doel van de video',
        'Beschrijf kort wat de video moet bereiken en welke toon hij moet hebben.'
      ]
    },
    screenplay: {
      heading: 'Titelpagina van het scenario',
      lines: [
        '**Titel:** {title}',
        '**Geschreven door:** {author}',
        '**Gebaseerd op:** [Vul de bron in, als die er is]',
        '**Genre:** [Vul het genre in]',
        '**Logline:** [Vul de logline in]',
        '**Versie:** [Vul het versienummer in]',
        '',
        '## Ontwikkelnotitie',
        'Vat het concept van het scenario samen en de creatieve grenzen die je tijdens het schrijven aanhoudt.'
      ]
    },
    manual: {
      heading: 'Blad van de handleiding',
      lines: [
        '**Documenttitel:** {title}',
        '**Auteur / Eigenaar:** {author}',
        '**Product / Systeem:** [Vul het product of systeem in]',
        '**Documentversie:** 0.1',
        '**Productversie:** [Vul de versie in]',
        '**Belangrijkste doelgroep:** [Eindgebruikers, operators, technisch team, inwerken]',
        '**Vereisten:** [Toegang, hulpmiddelen, omgeving, benodigd materiaal]',
        '',
        '## Doel van de handleiding',
        'Leg vast wat de handleiding mogelijk moet maken en welk praktisch resultaat ze de lezer moet garanderen.'
      ]
    }
  },
  manualOverviewSections: ['Voor wie deze handleiding is', 'Wat je ermee kunt', 'Grenzen, vereisten en reikwijdte'],
  manualSetupSections: ['Vereisten', 'Installatiestappen', 'Eerste controle'],
  manualProceduresSections: ['Hoofdstroom', 'Stap voor stap', 'Veelvoorkomende fouten en herstel'],
  manualReferenceSections: ['Opdrachten, sneltoetsen en parameters', 'Woordenlijst', 'Onderhoudsnotities'],
  videoOutlineSections: ['Openingshaak', 'Middendeel', 'Afsluiting en oproep tot actie'],
  videoScriptSections: ['Shot / Beeld', 'Stem / Dialoog', 'Graphics / Oproep tot actie'],
  sceneSections: ['BIN./BUI. - PLAATS - TIJD', 'Actie', 'Dialoog', 'Afsluiting'],
  newChapterSections: ['Doel', 'Uitwerking', 'Afsluiting'],
  newNoteItems: ['Kernpunt', 'Bron', 'Verder uitzoeken'],
  newSceneSections: ['Context', 'Actie', 'Afloop'],
  newDocument: 'Nieuw document',
  newFolder: 'Nieuwe map',
  newDocumentSlug: 'nieuw-document',
  bibliographyTitle: 'Literatuurlijst'
}

const pl: ProjectTemplateText = {
  hub: 'Centrum pisania',
  hubDescription: 'Notatki, zapiski i materiały pomocnicze, zawsze pod ręką podczas pisania.',
  notes: 'Notatki robocze',
  notesDescription: 'Trwałe notatki projektu, domyślnie pomijane w eksporcie.',
  scratchpad: 'Brudnopis',
  scratchpadDescription: 'Wolne miejsce na pomysły, przypomnienia i fragmenty bez ostatecznego kształtu.',
  sources: 'Źródła i odnośniki',
  sourcesDescription: 'Materiały pomocnicze i odnośniki robocze powiązane z projektem.',
  uploads: 'Przesłane dokumenty',
  uploadsDescription: 'Miejsce na lokalne dokumenty i załączniki do 500 MB.',
  project: 'Projekt',
  manuscript: 'Rękopis',
  manuscriptDescription: 'Pusta przestrzeń początkowa, którą można ukształtować według własnej struktury.',
  projectSheet: 'Karta projektu',
  projectSheetDescription: 'Neutralna pierwsza strona do określenia celu, odbiorców i formy projektu.',
  openingDocument: 'Dokument początkowy',
  openingDocumentDescription: 'Strona startowa, którą można dowolnie edytować lub usunąć.',
  openingDocumentLine: 'Zacznij tutaj albo dowolnie przebuduj binder, tak jak wygodnie się pracuje.',
  thesisTitlePage: 'Strona tytułowa',
  thesisTitlePageDescription: 'Edytowalna pierwsza strona z danymi pracy.',
  introduction: 'Wstęp',
  paperRoot: 'Artykuł naukowy',
  titlePage: 'Strona tytułowa',
  abstract: 'Abstrakt',
  body: 'Treść główna',
  bookRoot: 'Książka / esej',
  bookTitlePage: 'Strona tytułowa',
  outline: 'Spis treści i struktura',
  preface: 'Przedmowa',
  chapterOne: 'Rozdział 1',
  manualRoot: 'Podręcznik',
  manualSheet: 'Karta podręcznika',
  manualOverview: 'Przegląd i odbiorcy',
  manualSetup: 'Instalacja i konfiguracja',
  manualProcedures: 'Procedury',
  manualReference: 'Szybka ściąga',
  journalRoot: 'Czasopismo',
  issueSheet: 'Karta numeru',
  editorial: 'Wstępniak',
  currentIssue: 'Bieżący numer',
  articleOne: 'Artykuł 1',
  articleTwo: 'Artykuł 2',
  issueArchive: 'Archiwum numerów',
  articleRoot: 'Artykuł',
  articleTitlePage: 'Strona tytułowa i autorzy',
  headline: 'Tytuł i lead',
  articleBody: 'Treść artykułu',
  videoRoot: 'Scenariusz wideo',
  videoSheet: 'Karta scenariusza wideo',
  videoOutline: 'Plan',
  videoScript: 'Scenariusz',
  screenplayRoot: 'Scenariusz filmowy',
  screenplayTitlePage: 'Strona tytułowa scenariusza',
  actOne: 'Akt I',
  sceneOne: 'Scena 1',
  sheets: {
    blank: {
      heading: 'Karta projektu',
      lines: [
        '**Tytuł projektu:** {title}',
        '**Autor:** {author}',
        '**Cel redakcyjny:** [Opisz, co ma powstać]',
        '**Planowany format końcowy:** [Książka, poradnik, kurs, zbiór, dossier, inny]',
        '**Odbiorcy:** [Wpisz głównych odbiorców]',
        '',
        '## Jak korzystać z tego projektu',
        '- Sekcje początkowe można dowolnie przemianować lub usunąć.',
        '- Dodawaj dokumenty i foldery z bindera, aby zbudować własną strukturę.',
        '- Korzystaj z centrum pisania do notatek, odnośników i lokalnych materiałów pomocniczych.'
      ]
    },
    thesis: {
      heading: 'Strona tytułowa',
      lines: [
        '**Tytuł pracy:** {title}',
        '**Student:** {author}',
        '**Promotor:** [Wpisz imię i nazwisko promotora]',
        '**Promotor pomocniczy:** [Wpisz imię i nazwisko promotora pomocniczego]',
        '**Kierunek studiów:** [Wpisz kierunek]',
        '**Wydział / Katedra:** {department|[Wpisz wydział]}',
        '**Uczelnia / Instytucja:** {institution|[Wpisz uczelnię]}',
        '**Rok akademicki:** [Wpisz rok akademicki]',
        '',
        '## Uwagi robocze',
        '- Uzupełnij pola w nawiasach kwadratowych przed eksportem.',
        '- Pozostaw tę stronę na początku projektu, aby strona tytułowa była zawsze gotowa.'
      ]
    },
    paper: {
      heading: 'Strona tytułowa',
      lines: [
        '**Tytuł:** {title}',
        '**Pierwszy autor:** {author}',
        '**Afiliacja:** {institution|[Wpisz afiliację]}',
        '**Współautorzy:** [Wpisz współautorów]',
        '**Autor korespondencyjny:** [Wpisz kontakt]',
        '**Czasopismo / Konferencja:** [Wpisz miejsce publikacji]',
        '**Słowa kluczowe:** [Wpisz słowa kluczowe]',
        '',
        '## Krótki abstrakt',
        'Napisz tu streszczenie do dopracowania i ponownego użycia w dokumencie końcowym.'
      ]
    },
    book: {
      heading: 'Strona tytułowa',
      lines: [
        '**Tytuł dzieła:** {title}',
        '**Autor:** {author}',
        '**Podtytuł:** [Wpisz podtytuł]',
        '**Seria / Wydawnictwo:** [Wpisz serię lub wydawnictwo]',
        '**Wydanie / Wersja:** [Wpisz wersję]',
        '',
        '## Uwaga redakcyjna',
        'Zbierz na tej stronie dane otwierające książkę przed napisaniem wersji ostatecznej.'
      ]
    },
    article: {
      heading: 'Strona tytułowa i autorzy',
      lines: [
        '**Tytuł:** {title}',
        '**Podpis:** {author}',
        '**Tytuł publikacji:** [Wpisz tytuł publikacji]',
        '**Dział / Rubryka:** [Wpisz rubrykę]',
        '**Data:** [Wpisz datę]',
        '**Tagi / Słowa kluczowe:** [Wpisz tagi]',
        '',
        '## Streszczenie redakcyjne',
        'Dodaj tu główną myśl artykułu i kluczowe punkty, które mają być widoczne podczas pisania.'
      ]
    },
    journal: {
      heading: 'Karta numeru',
      lines: [
        '**Tytuł publikacji:** {title}',
        '**Numer / Wydanie:** [Wpisz numer]',
        '**Redaktor naczelny:** [Wpisz imię i nazwisko]',
        '**Sekretarz redakcji:** [Wpisz imię i nazwisko]',
        '**Data wydania:** [Wpisz datę]',
        '**Temat numeru:** [Wpisz temat]',
        '',
        '## Plan wydania',
        '- Wstępniak',
        '- Artykuł główny',
        '- Artykuł dodatkowy',
        '- Uwagi końcowe'
      ]
    },
    videoScript: {
      heading: 'Karta scenariusza wideo',
      lines: [
        '**Tytuł projektu:** {title}',
        '**Autor:** {author}',
        '**Klient / Marka:** [Wpisz klienta]',
        '**Reżyseria / Produkcja:** [Wpisz imię i nazwisko]',
        '**Format:** [Spot, treść marki, poradnik, media społecznościowe, krótki dokument]',
        '**Szacowany czas:** [Wpisz czas trwania]',
        '**Wezwanie do działania:** [Wpisz wezwanie do działania]',
        '',
        '## Cel filmu',
        'Opisz krótko, co film ma osiągnąć i jaki ma mieć ton.'
      ]
    },
    screenplay: {
      heading: 'Strona tytułowa scenariusza',
      lines: [
        '**Tytuł:** {title}',
        '**Scenariusz:** {author}',
        '**Na podstawie:** [Wpisz pierwowzór, jeśli istnieje]',
        '**Gatunek:** [Wpisz gatunek]',
        '**Logline:** [Wpisz logline]',
        '**Wersja:** [Wpisz numer wersji]',
        '',
        '## Uwaga rozwojowa',
        'Podsumuj koncepcję scenariusza i ograniczenia twórcze, których należy się trzymać podczas pisania.'
      ]
    },
    manual: {
      heading: 'Karta podręcznika',
      lines: [
        '**Tytuł dokumentu:** {title}',
        '**Autor / Właściciel:** {author}',
        '**Produkt / System:** [Wpisz produkt lub system]',
        '**Wersja dokumentu:** 0.1',
        '**Wersja produktu:** [Wpisz wersję]',
        '**Główni odbiorcy:** [Użytkownicy końcowi, operatorzy, zespół techniczny, wdrożenie]',
        '**Wymagania wstępne:** [Dostępy, narzędzia, środowisko, potrzebne materiały]',
        '',
        '## Cel podręcznika',
        'Określ, co podręcznik ma umożliwić i jaki praktyczny rezultat ma zapewnić czytelnikowi.'
      ]
    }
  },
  manualOverviewSections: ['Dla kogo jest ten podręcznik', 'Co umożliwia', 'Ograniczenia, wymagania i zakres'],
  manualSetupSections: ['Wymagania', 'Kroki instalacji', 'Pierwsze sprawdzenie'],
  manualProceduresSections: ['Główny przebieg', 'Krok po kroku', 'Częste błędy i odzyskiwanie'],
  manualReferenceSections: ['Polecenia, skróty i parametry', 'Słowniczek', 'Uwagi dotyczące utrzymania'],
  videoOutlineSections: ['Otwarcie', 'Część główna', 'Zakończenie i wezwanie do działania'],
  videoScriptSections: ['Ujęcie / Obraz', 'Głos / Dialog', 'Grafika / Wezwanie do działania'],
  sceneSections: ['WN./PL. - MIEJSCE - PORA', 'Akcja', 'Dialogi', 'Zakończenie'],
  newChapterSections: ['Cel', 'Rozwinięcie', 'Zakończenie'],
  newNoteItems: ['Kluczowa myśl', 'Źródło', 'Do pogłębienia'],
  newSceneSections: ['Kontekst', 'Akcja', 'Wynik'],
  newDocument: 'Nowy dokument',
  newFolder: 'Nowy folder',
  newDocumentSlug: 'nowy-dokument',
  bibliographyTitle: 'Bibliografia'
}

const pt: ProjectTemplateText = {
  hub: 'Espaço de escrita',
  hubDescription: 'Notas, apontamentos e material de apoio, sempre à mão durante a escrita.',
  notes: 'Notas de trabalho',
  notesDescription: 'Notas permanentes do projeto, excluídas da exportação por predefinição.',
  scratchpad: 'Rascunho',
  scratchpadDescription: 'Espaço livre para ideias, lembretes e fragmentos ainda sem forma.',
  sources: 'Fontes e referências',
  sourcesDescription: 'Material de apoio e referências de trabalho ligados ao projeto.',
  uploads: 'Documentos carregados',
  uploadsDescription: 'Contentor de documentos e anexos locais até 500 MB.',
  project: 'Projeto',
  manuscript: 'Manuscrito',
  manuscriptDescription: 'Um espaço inicial vazio para moldar segundo a estrutura editorial pretendida.',
  projectSheet: 'Ficha do projeto',
  projectSheetDescription: 'Uma primeira página neutra para definir o objetivo, o público e a forma do projeto.',
  openingDocument: 'Documento inicial',
  openingDocumentDescription: 'Uma página de partida que pode ser editada livremente ou eliminada.',
  openingDocumentLine: 'Comece aqui ou reorganize livremente o binder de acordo com a forma de trabalhar.',
  thesisTitlePage: 'Página de rosto',
  thesisTitlePageDescription: 'Uma primeira página editável com os dados da tese.',
  introduction: 'Introdução',
  paperRoot: 'Artigo científico',
  titlePage: 'Página de rosto',
  abstract: 'Resumo',
  body: 'Corpo do texto',
  bookRoot: 'Livro / Ensaio',
  bookTitlePage: 'Página de rosto',
  outline: 'Índice e arquitetura',
  preface: 'Prefácio',
  chapterOne: 'Capítulo 1',
  manualRoot: 'Manual',
  manualSheet: 'Ficha do manual',
  manualOverview: 'Visão geral e público',
  manualSetup: 'Instalação e configuração',
  manualProcedures: 'Procedimentos',
  manualReference: 'Referência rápida',
  journalRoot: 'Jornal',
  issueSheet: 'Ficha do número',
  editorial: 'Editorial',
  currentIssue: 'Número atual',
  articleOne: 'Artigo 1',
  articleTwo: 'Artigo 2',
  issueArchive: 'Arquivo de números',
  articleRoot: 'Artigo',
  articleTitlePage: 'Página de título e créditos',
  headline: 'Título e resumo',
  articleBody: 'Corpo do artigo',
  videoRoot: 'Guião de vídeo',
  videoSheet: 'Ficha do guião de vídeo',
  videoOutline: 'Alinhamento',
  videoScript: 'Guião',
  screenplayRoot: 'Argumento',
  screenplayTitlePage: 'Página de rosto do argumento',
  actOne: 'Ato I',
  sceneOne: 'Cena 1',
  sheets: {
    blank: {
      heading: 'Ficha do projeto',
      lines: [
        '**Título do projeto:** {title}',
        '**Autor:** {author}',
        '**Objetivo editorial:** [Descreva o que pretende construir]',
        '**Formato final previsto:** [Livro, guia, curso, coletânea, dossiê, outro]',
        '**Público:** [Indique os destinatários principais]',
        '',
        '## Como usar este projeto',
        '- As secções iniciais podem ser renomeadas ou eliminadas à vontade.',
        '- Adicione documentos e pastas a partir do binder para construir a estrutura editorial.',
        '- Use o espaço de escrita para notas, referências e material de apoio local.'
      ]
    },
    thesis: {
      heading: 'Página de rosto',
      lines: [
        '**Título da tese:** {title}',
        '**Estudante:** {author}',
        '**Orientador(a):** [Indique o nome do orientador]',
        '**Coorientador(a):** [Indique o nome do coorientador]',
        '**Curso:** [Indique o curso]',
        '**Departamento:** {department|[Indique o departamento]}',
        '**Universidade / Instituição:** {institution|[Indique a universidade]}',
        '**Ano letivo:** [Indique o ano letivo]',
        '',
        '## Notas de trabalho',
        '- Preencha os campos entre parênteses retos antes de exportar.',
        '- Mantenha esta página no início do projeto para ter a página de rosto sempre pronta.'
      ]
    },
    paper: {
      heading: 'Página de rosto',
      lines: [
        '**Título:** {title}',
        '**Autor principal:** {author}',
        '**Afiliação:** {institution|[Indique a afiliação]}',
        '**Coautores:** [Indique os coautores]',
        '**Autor correspondente:** [Indique o contacto]',
        '**Revista / Conferência:** [Indique o local de publicação]',
        '**Palavras-chave:** [Indique as palavras-chave]',
        '',
        '## Resumo breve',
        'Escreva aqui um resumo para aperfeiçoar e reutilizar no documento final.'
      ]
    },
    book: {
      heading: 'Página de rosto',
      lines: [
        '**Título da obra:** {title}',
        '**Autor:** {author}',
        '**Subtítulo:** [Indique o subtítulo]',
        '**Coleção / Editora:** [Indique a coleção ou a editora]',
        '**Edição / Revisão:** [Indique a versão]',
        '',
        '## Nota editorial',
        'Use esta página para reunir os dados de abertura do livro antes da versão definitiva.'
      ]
    },
    article: {
      heading: 'Página de título e créditos',
      lines: [
        '**Título:** {title}',
        '**Assinatura:** {author}',
        '**Publicação:** [Indique a publicação]',
        '**Secção / Rubrica:** [Indique a rubrica]',
        '**Data:** [Indique a data]',
        '**Etiquetas / Palavras-chave:** [Indique as etiquetas]',
        '',
        '## Resumo editorial',
        'Adicione aqui o foco do artigo e os pontos-chave a manter visíveis durante a escrita.'
      ]
    },
    journal: {
      heading: 'Ficha do número',
      lines: [
        '**Publicação:** {title}',
        '**Número / Edição:** [Indique o número]',
        '**Diretor(a):** [Indique o nome]',
        '**Editor(a) executivo(a):** [Indique o nome]',
        '**Data de saída:** [Indique a data]',
        '**Tema do número:** [Indique o tema]',
        '',
        '## Plano editorial',
        '- Editorial',
        '- Artigo principal',
        '- Artigo secundário',
        '- Notas finais'
      ]
    },
    videoScript: {
      heading: 'Ficha do guião de vídeo',
      lines: [
        '**Título do projeto:** {title}',
        '**Autor:** {author}',
        '**Cliente / Marca:** [Indique o cliente]',
        '**Realização / Produção:** [Indique o nome]',
        '**Formato:** [Anúncio, conteúdo de marca, tutorial, redes sociais, documentário curto]',
        '**Duração estimada:** [Indique a duração]',
        '**Apelo à ação:** [Indique o apelo à ação]',
        '',
        '## Objetivo do vídeo',
        'Defina em poucas palavras o que o vídeo deve alcançar e que tom deve ter.'
      ]
    },
    screenplay: {
      heading: 'Página de rosto do argumento',
      lines: [
        '**Título:** {title}',
        '**Escrito por:** {author}',
        '**Baseado em:** [Indique a obra de origem, se existir]',
        '**Género:** [Indique o género]',
        '**Logline:** [Indique a logline]',
        '**Versão:** [Indique o número da versão]',
        '',
        '## Nota de desenvolvimento',
        'Resuma o conceito do argumento e os limites criativos a manter durante a escrita.'
      ]
    },
    manual: {
      heading: 'Ficha do manual',
      lines: [
        '**Título do documento:** {title}',
        '**Autor / Responsável:** {author}',
        '**Produto / Sistema:** [Indique o produto ou sistema]',
        '**Versão do documento:** 0.1',
        '**Versão do produto:** [Indique a versão]',
        '**Público principal:** [Utilizadores finais, operadores, equipa técnica, integração]',
        '**Pré-requisitos:** [Acessos, ferramentas, ambiente, materiais necessários]',
        '',
        '## Objetivo do manual',
        'Defina o que o manual deve permitir fazer e que resultado prático deve garantir a quem o lê.'
      ]
    }
  },
  manualOverviewSections: ['A quem se destina este manual', 'O que permite fazer', 'Limites, pré-requisitos e âmbito'],
  manualSetupSections: ['Requisitos', 'Passos de instalação', 'Verificação inicial'],
  manualProceduresSections: ['Fluxo principal', 'Procedimento passo a passo', 'Erros comuns e recuperação'],
  manualReferenceSections: ['Comandos, atalhos e parâmetros', 'Glossário', 'Notas de manutenção'],
  videoOutlineSections: ['Gancho inicial', 'Sequência central', 'Fecho e apelo à ação'],
  videoScriptSections: ['Plano / Imagem', 'Voz / Diálogo', 'Grafismo / Apelo à ação'],
  sceneSections: ['INT./EXT. - LOCAL - MOMENTO', 'Ação', 'Diálogos', 'Fecho'],
  newChapterSections: ['Objetivo', 'Desenvolvimento', 'Fecho'],
  newNoteItems: ['Ponto-chave', 'Fonte', 'A aprofundar'],
  newSceneSections: ['Contexto', 'Ação', 'Resultado'],
  newDocument: 'Novo documento',
  newFolder: 'Nova pasta',
  newDocumentSlug: 'novo-documento',
  bibliographyTitle: 'Referências bibliográficas'
}

export const PROJECT_TEMPLATE_TEXT: Record<ProjectTemplateLocale, ProjectTemplateText> = {
  'it-IT': it,
  'en-US': en,
  'de-DE': de,
  'es-ES': es,
  'fr-FR': fr,
  'nl-NL': nl,
  'pl-PL': pl,
  'pt-PT': pt
}

/** The text for a project language: an exact match, then the same language, then English. */
export function projectTemplateText(language: string | undefined): ProjectTemplateText {
  if (language && language in PROJECT_TEMPLATE_TEXT) {
    return PROJECT_TEMPLATE_TEXT[language as ProjectTemplateLocale]
  }
  const prefix = (language ?? '').slice(0, 2).toLowerCase()
  const sameLanguage = PROJECT_TEMPLATE_LOCALES.find((locale) => locale.startsWith(`${prefix}-`))
  return PROJECT_TEMPLATE_TEXT[sameLanguage ?? 'en-US']
}

/** Text a person typed, written so that Markdown shows it as it is: `<…>` or `*` in a title is no markup. */
export function asTyped(value: string): string {
  return value.replace(/[\\`*<[\]^~$]|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, '\\$&')
}

/** Fills `{title}`, `{author}`, `{department|fallback}` and `{institution|fallback}` in a template line. */
export function fillTemplateLine(
  line: string,
  values: { title: string; author: string; department?: string; institution?: string }
): string {
  return line.replace(/\{(title|author|department|institution)(?:\|([^}]*))?\}/g, (_match, key: keyof typeof values, fallback?: string) => {
    const value = values[key]
    return value ? asTyped(value) : (fallback ?? '')
  })
}

/** The bibliography heading in every language, as citation profiles store it. */
export function bibliographyTitles(): Record<ProjectTemplateLocale, string> {
  return Object.fromEntries(
    PROJECT_TEMPLATE_LOCALES.map((locale) => [locale, PROJECT_TEMPLATE_TEXT[locale].bibliographyTitle])
  ) as Record<ProjectTemplateLocale, string>
}
