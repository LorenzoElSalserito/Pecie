import type { ManualContent } from './structure'

/** Il manuale in italiano. */
export const manualItIT: ManualContent = {
  intro:
    'Tutte le funzioni di Pecie, capitolo per capitolo: a cosa servono, come si usano e cosa è utile sapere.',
  searchLabel: 'Cerca nel manuale',
  searchEmpty: 'Nessun argomento corrisponde alla ricerca.',
  chaptersLabel: 'Capitoli',
  stepsHeading: 'Come si fa',
  tipsHeading: 'Buono a sapersi',
  chapters: {
    start: {
      title: 'Per iniziare',
      intro: 'Configura Pecie una volta, crea il primo progetto e ritrova i tuoi progetti.'
    },
    writing: {
      title: 'Scrivere',
      intro: 'L’editor, i suoi strumenti e tutto ciò che aiuta a scrivere una pagina.'
    },
    organizing: {
      title: 'Organizzare il progetto',
      intro:
        'Dai una struttura al progetto, descrivi ogni pagina e guarda l’opera da punti di vista diversi.'
    },
    research: {
      title: 'Ricerca e fonti',
      intro: 'Tieni note, PDF, documenti di riferimento e citazioni accanto al testo.'
    },
    history: {
      title: 'Cronologia e versioni',
      intro:
        'Ogni versione salvata resta disponibile: confronta, recupera e segna i momenti importanti.'
    },
    output: {
      title: 'Esportazione e condivisione',
      intro: 'Trasforma il progetto in file finiti, oppure consegnalo a qualcun altro in sicurezza.'
    },
    settings: {
      title: 'Impostazioni e aiuto',
      intro: 'Adatta Pecie al tuo modo di lavorare e tieni in ordine i dati locali.'
    }
  },
  topics: {
    firstRun: {
      title: 'Il primo avvio',
      summary:
        'La prima volta che apri Pecie, una breve configurazione ti chiede dove tenere i progetti e chi sei. Puoi cambiare entrambe le cose in seguito da {ui.settings}.',
      steps: [
        'Scegli la {ui.workspaceLabel}: i nuovi progetti vengono creati lì.',
        'Compila il profilo autore. {ui.authorName} è obbligatorio; ruolo, istituzione e dipartimento sono facoltativi.',
        'Scegli la lingua dell’interfaccia e il tema, poi conferma. Pecie apre la schermata iniziale.'
      ],
      tips: [
        'Pecie parte nella lingua del sistema, se è una delle otto che conosce.',
        'Il profilo autore viene riusato in ogni progetto, per esempio nei frontespizi.'
      ]
    },
    createProject: {
      title: 'Creare un progetto',
      summary:
        'Un progetto è una cartella che termina in .pe e contiene pagine, note, allegati e cronologia. Si crea dalla schermata iniziale.',
      steps: [
        'Scrivi il {ui.projectTitle}. Pecie ne ricava il nome della cartella.',
        'Scegli un {ui.template} tra le schede; il pannello a destra spiega cosa prepara ciascuno.',
        'Scegli la {ui.projectLanguage}: titoli delle pagine e testi iniziali del progetto sono scritti in quella lingua.',
        'Controlla la {ui.destinationDirectory}, cambiala con {ui.browse} se serve, poi scegli {ui.startWriting}.'
      ],
      tips: [
        'La lingua del progetto può essere diversa da quella dell’interfaccia: puoi scrivere in olandese con Pecie in italiano.',
        'Tutto resta sul tuo computer. Nulla viene inviato online.'
      ]
    },
    templates: {
      title: 'I modelli',
      summary:
        'Ogni modello avvia il progetto con una struttura adatta a un tipo di lavoro: progetto vuoto, tesi, articolo scientifico, libro o saggio, manuale, rivista, articolo, copione video o sceneggiatura.',
      steps: [
        'Leggi la scheda di un modello: “Ideale per”, “Struttura iniziale” e “Cosa prepara” lo descrivono.',
        'Scegli il più vicino. Ogni pagina e cartella che crea si può rinominare, spostare o eliminare.',
        'Completa i campi tra parentesi quadre, come [Dipartimento], nel frontespizio o nella scheda progetto.'
      ],
      tips: [
        'Ogni modello include un hub di scrittura per note e materiale di lavoro che non viene esportato.',
        'Anche le pagine aggiunte in seguito partono nella lingua del progetto.'
      ]
    },
    openProjects: {
      title: 'Aprire i progetti e i progetti recenti',
      summary:
        'La schermata iniziale elenca i progetti recenti e permette di aprire qualsiasi altra cartella di progetto.',
      steps: [
        'Scegli un progetto recente, oppure {ui.quickResume} per tornare all’ultimo.',
        'Per aprire un progetto che non è in elenco, scegli {ui.openExisting} e seleziona la sua cartella .pe.',
        'Togli un progetto dall’elenco con il pulsante accanto. La cartella non viene toccata.'
      ],
      tips: [
        'Un progetto recente la cui cartella è stata spostata o eliminata viene segnato come non disponibile, con il motivo.',
        'Dentro un progetto, {ui.moreActions} offre {ui.openAnotherProject} e {ui.newProject}.'
      ]
    },
    manageProjects: {
      title: 'Archiviare, ripristinare ed eliminare i progetti',
      summary: '{ui.manageProjects} tiene corto l’elenco dei progetti attivi senza perdere nulla.',
      steps: [
        'Nella schermata iniziale scegli {ui.manageProjects}.',
        'Scegli {ui.archiveProject} per togliere un progetto dall’elenco attivo; {ui.restoreProject} lo riporta indietro.',
        'Scegli {ui.deleteProject} solo per cancellare la cartella del progetto dal disco. Pecie chiede prima conferma.'
      ],
      tips: [
        'L’eliminazione cancella tutte le pagine, gli allegati e la cronologia del progetto e non si può annullare. Se hai dubbi, archivialo.'
      ]
    },
    recoverProject: {
      title: 'Recuperare un progetto danneggiato',
      summary:
        'Se i file che descrivono un progetto mancano o non sono leggibili, Pecie spiega cosa non va e può ricostruire i tuoi testi in un nuovo progetto.',
      steps: [
        'Apri il progetto come al solito. Se non si apre, una finestra elenca i problemi trovati.',
        'Scegli {ui.recoveryAction}. Pecie crea un nuovo progetto accanto a quello danneggiato, con i testi che trova in docs/ e research/.',
        'Apri il nuovo progetto e leggi il resoconto del recupero: elenca cosa è stato recuperato e cosa no.'
      ],
      tips: [
        'La cartella danneggiata non viene mai modificata, quindi puoi ancora tentare altre strade per recuperarla.'
      ]
    },
    editor: {
      title: 'Lo spazio di lavoro',
      summary:
        'Dentro un progetto la finestra ha tre zone: la struttura a sinistra, l’editor al centro e il pannello di contesto a destra.',
      steps: [
        'Seleziona una pagina nella struttura per aprirla nell’editor.',
        'Usa {ui.showStructure} e {ui.showContextPanel} per mostrare o nascondere i pannelli laterali quando ti serve più spazio.',
        'Cambia vista con le schede in alto: {ui.workspaceViewEditor}, {ui.workspaceViewResearch}, {ui.workspaceViewTimeline}, {ui.workspaceViewOutliner}, {ui.workspaceViewCorkboard} e {ui.workspaceViewScrivenings}.'
      ],
      tips: ['{ui.backToProjects} torna alla schermata iniziale; prima il lavoro viene salvato.']
    },
    formatting: {
      title: 'Formattare il testo',
      summary:
        'Le pagine si scrivono in Markdown, testo semplice con segni leggeri per titoli, enfasi ed elenchi. La barra di formattazione scrive i segni al posto tuo.',
      steps: [
        'Seleziona alcune parole, oppure metti il cursore dove vuoi scrivere.',
        'Scegli un pulsante della barra di formattazione: titolo, grassetto, corsivo, elenchi, citazione, link, nota, tabella e altro.',
        'Oppure usa la tastiera: ogni pulsante mostra la sua scorciatoia, come Ctrl+B per il grassetto (Cmd+B su macOS).'
      ],
      tips: [
        'La sezione {ui.guideCenterSectionMarkdown} di questa guida mostra ogni segno con un esempio da copiare.'
      ]
    },
    editorViews: {
      title: 'Scrivere, vedere l’anteprima o entrambe le cose',
      summary:
        'L’editor mostra il testo come lo scrivi, come apparirà, oppure entrambi affiancati.',
      steps: [
        'Scegli {ui.editorViewWrite} per scrivere il testo Markdown.',
        'Scegli {ui.editorViewPreview} per leggere la pagina formattata, con immagini, tabelle e diagrammi.',
        'Scegli {ui.editorViewSplit} per scrivere da un lato e vedere il risultato dall’altro.'
      ],
      tips: ['Nell’anteprima un link a un’altra pagina apre quella pagina.']
    },
    saving: {
      title: 'Salvare',
      summary:
        'Pecie salva la pagina da solo mentre scrivi. Il salvataggio manuale registra anche una versione nella linea del tempo.',
      steps: [
        'Scrivi: dopo una breve pausa la pagina viene salvata in automatico.',
        'Scegli {ui.saveNow} o premi Ctrl+S (Cmd+S su macOS) quando arrivi a un punto da conservare: Pecie salva e registra un punto di salvataggio.',
        'Guarda la barra di stato: dice quando ci sono modifiche non salvate e quando la pagina è stata salvata.'
      ],
      tips: [
        'Se un salvataggio non riesce, il testo resta nell’editor e Pecie spiega perché. Non si perde nulla.'
      ]
    },
    focusModes: {
      title: 'Modalità concentrazione e macchina da scrivere',
      summary: 'Due modi per tenere l’attenzione sul testo.',
      steps: [
        'Scegli {ui.focusMode} nella barra di stato: i pannelli laterali spariscono e il testo va al centro. Premi Esc per uscire.',
        'Scegli {ui.typewriterMode}: la riga che stai scrivendo resta verso il centro dello schermo.'
      ],
      tips: ['Puoi usare le due modalità insieme.']
    },
    wordGoal: {
      title: 'Conteggio parole e obiettivi',
      summary:
        'La barra di stato conta le parole della pagina. Puoi dare a ogni pagina un obiettivo e seguire i progressi.',
      steps: [
        'Scegli {ui.setWordGoal} nella barra di stato.',
        'Scrivi il numero di parole a cui punti e salva l’obiettivo.',
        'La barra di stato mostra a che punto sei; puoi cambiare o togliere l’obiettivo in qualsiasi momento.'
      ],
      tips: ['Il pannello di contesto mostra anche le parole scritte nella sessione in corso.']
    },
    fonts: {
      title: 'I caratteri',
      summary:
        'Un carattere vale per tutta l’interfaccia e come carattere predefinito dei documenti. Parti di una pagina possono usarne un altro, come in un programma di videoscrittura.',
      steps: [
        'Apri {ui.settings} e scegli {ui.fontPickerChange} sotto {ui.fontPreference}. Cerca o sfoglia i caratteri per tipo e conferma.',
        'Per cambiare il carattere di un passaggio, selezionalo e scegli un carattere da {ui.markdownFont} nella barra di formattazione.',
        'Scegli {ui.markdownFontDefault} per ridare al passaggio il carattere predefinito.'
      ],
      tips: [
        'Tutti i caratteri sono inclusi in Pecie e le esportazioni PDF li incorporano, così il PDF appare uguale su ogni computer.',
        'Le esportazioni DOCX, ODT e HTML mantengono il testo ma non il carattere dei singoli passaggi.'
      ]
    },
    images: {
      title: 'Le immagini',
      summary: 'Le immagini vengono copiate nel progetto, così viaggiano insieme a lui.',
      steps: [
        'Scegli {ui.markdownImage} nella barra di formattazione e seleziona un file PNG, JPG, WebP o GIF.',
        'Scrivi il {ui.imageDialogAltText}: descrive l’immagine a chi non può vederla.',
        'Scegli {ui.imageDialogConfirm}. L’immagine compare nell’anteprima e nelle esportazioni.'
      ],
      tips: [
        'Se una pagina usa immagini di cartelle esterne al progetto, Pecie propone {ui.externalImagesAction} perché il progetto resti completo.',
        'La stessa immagine inserita due volte viene conservata una volta sola.'
      ]
    },
    visualBlocks: {
      title: 'Diagrammi, mappe mentali e grafici',
      summary:
        'Pecie disegna diagrammi, mappe mentali e grafici a partire da una breve descrizione testuale conservata nella pagina.',
      steps: [
        'Scegli {ui.visualBlocksMermaid}, {ui.visualBlocksMarkmap} o {ui.visualBlocksChart} nella barra di formattazione.',
        'Modifica l’esempio che Pecie inserisce: nomi, passaggi, valori.',
        'Apri l’anteprima per vedere il disegno. Le esportazioni lo includono come immagine.'
      ],
      tips: [
        'Le didascalie sotto i diagrammi seguono la lingua del progetto nelle anteprime e nelle esportazioni.'
      ]
    },
    pageLinks: {
      title: 'Collegamenti tra pagine',
      summary: 'Scrivi il titolo di un’altra pagina tra doppie parentesi quadre per collegarla.',
      steps: [
        'Digita [[Titolo pagina]] nel testo. Per mostrare altre parole scrivi [[Titolo pagina|testo mostrato]].',
        'Nell’anteprima scegli il collegamento per aprire quella pagina, con il mouse o la tastiera.',
        'Apri il pannello di contesto: {ui.backlinksTitle} elenca le pagine e le note che rimandano alla pagina che stai leggendo.'
      ],
      tips: [
        'Un collegamento a una pagina che non esiste viene segnato come mancante: crea una pagina con quel titolo per completarlo.',
        'Prima di eliminare una pagina, Pecie ti dice quanti collegamenti verso di essa smetteranno di funzionare.'
      ]
    },
    pageOutline: {
      title: 'Indice della pagina',
      summary: 'I titoli della pagina formano un indice con cui muoversi nei testi lunghi.',
      steps: [
        'Scrivi i titoli con #, ## e così via.',
        'Apri {ui.documentOutline} nel pannello di contesto.',
        'Scegli un titolo per raggiungerlo, nell’editor o nell’anteprima.'
      ],
      tips: []
    },
    pageMarkers: {
      title: 'Fine pagina',
      summary:
        'Per i formati impaginati come il PDF, Pecie può mostrare dove finirà probabilmente ogni pagina.',
      steps: [
        'Scegli {ui.showPageMarkers} nella barra di stato.',
        'Leggi i segni nell’anteprima: stimano dove cadono i salti di pagina.'
      ],
      tips: [
        'I segni sono una stima: l’impaginazione finale dipende dall’esportazione. I formati senza pagine fisse, come l’EPUB, non ne hanno.'
      ]
    },
    structure: {
      title: 'La struttura del progetto',
      summary:
        'La struttura a sinistra contiene pagine e cartelle in ordine di lettura. Le cartelle raggruppano le pagine; le pagine contengono il testo.',
      steps: [
        'Scegli {ui.newNode}, indica se è una pagina o una cartella, dagli un titolo e scegli dove va.',
        'Una nuova pagina può partire vuota, da un modello (capitolo, note, scena) o come copia di un’altra pagina ({ui.newNodeContentSourceDuplicate}).',
        'Trascina pagine e cartelle per riordinarle, o per spostarle in un’altra cartella.',
        'Usa {ui.binderMoveInto} e {ui.binderMoveOut} per cambiare cartella senza trascinare, e {ui.deleteNode} per eliminare dopo la conferma.'
      ],
      tips: [
        'Eliminare una cartella elimina anche le pagine che contiene. Pecie mostra quante sono prima della conferma.'
      ]
    },
    structureKeyboard: {
      title: 'La struttura dalla tastiera',
      summary: 'Tutto, nella struttura, funziona senza mouse.',
      steps: [
        'Le frecce su e giù passano da un elemento all’altro; Inizio e Fine vanno al primo e all’ultimo.',
        'La freccia destra apre una cartella, la freccia sinistra la chiude o sale alla cartella superiore.',
        'Invio apre nell’editor la pagina selezionata.',
        'Alt con le frecce sposta l’elemento: su, giù, dentro la cartella sopra o fuori dalla sua cartella. Canc lo elimina dopo la conferma.'
      ],
      tips: []
    },
    pageDetails: {
      title: 'Dettagli della pagina',
      summary:
        'Ogni pagina può avere uno stato, dei tag, un breve riassunto e una scelta sull’esportazione.',
      steps: [
        'Apri {ui.pageDetailsTitle} nel pannello di contesto.',
        'Scegli lo stato: Bozza, In corso, Da rivedere o Definitivo.',
        'Aggiungi i {ui.pageDetailsTags}, separati da virgole, e scrivi una {ui.pageDetailsSummary}.',
        'Togli la spunta a {ui.pageDetailsIncludeInExport} per le pagine che devono restare fuori dal documento finito.'
      ],
      tips: ['La scaletta, la bacheca e la ricerca usano questi dettagli.']
    },
    writingHub: {
      title: 'Hub di scrittura e note',
      summary:
        'L’hub di scrittura raccoglie note, appunti, fonti e allegati. Sostengono il lavoro e non vengono esportati.',
      steps: [
        'Apri la cartella dell’hub di scrittura nella struttura e aggiungi le note come qualsiasi altra pagina.',
        'Per usare una nota in una pagina, trascinala dalla struttura nell’editor: il suo testo viene aggiunto dove la rilasci.',
        'Conserva file e documenti nel progetto con {ui.importAttachment}.'
      ],
      tips: []
    },
    outliner: {
      title: 'Scaletta',
      summary:
        'Una tabella di tutte le pagine con stato, tag, ultima modifica e scelta di esportazione.',
      steps: [
        'Scegli {ui.workspaceViewOutliner} tra le viste.',
        'Leggi il progetto a colpo d’occhio e individua le pagine su cui lavorare.',
        'Scegli un titolo per selezionare la pagina; sceglilo di nuovo per aprirla nell’editor.'
      ],
      tips: []
    },
    corkboard: {
      title: 'Bacheca',
      summary:
        'Ogni pagina come una scheda con il suo riassunto, come cartoncini appuntati su una bacheca.',
      steps: [
        'Scegli {ui.workspaceViewCorkboard} tra le viste.',
        'Leggi i riassunti per controllare il filo del lavoro.',
        'Scegli una scheda per selezionare la pagina; sceglila di nuovo per aprirla.'
      ],
      tips: [
        'Una scheda senza riassunto rimanda ai dettagli della pagina, dove puoi scriverne uno.'
      ]
    },
    scrivenings: {
      title: 'Testo continuo',
      summary: 'Leggi e modifica più pagine una dopo l’altra, come un unico testo.',
      steps: [
        'Scegli {ui.workspaceViewScrivenings} tra le viste.',
        'Scegli le pagine: {ui.scriveningsSelectAll}, {ui.scriveningsUseBinderSelection}, oppure spuntale una per una.',
        'Modifica direttamente qualsiasi pagina: ciascuna viene salvata nel suo file, da sola o con Ctrl+S.',
        'Scegli {ui.scriveningsOpenInEditor} per continuare su una pagina con tutti gli strumenti dell’editor.'
      ],
      tips: []
    },
    search: {
      title: 'Ricerca, filtri e ricerche salvate',
      summary:
        'La ricerca trova parole nei titoli, nelle pagine, nelle note, nei nomi degli allegati e nel testo dei documenti di riferimento.',
      steps: [
        'Scegli {ui.globalSearchTitle} nel pannello della struttura e scrivi cosa cerchi.',
        'Restringi i risultati con i {ui.searchFiltersLegend}: tag, stato, tipo, data di modifica o modifiche dopo un traguardo.',
        'Scegli {ui.savedSearchSave} per tenere una ricerca che usi spesso; viene conservata nel progetto.'
      ],
      tips: ['Scegli un risultato per aprire la pagina o il documento in cui è stato trovato.']
    },
    researchView: {
      title: 'La vista Ricerca',
      summary:
        'Uno spazio per note di ricerca e PDF, collegati al manoscritto ma esclusi dalle esportazioni.',
      steps: [
        'Scegli {ui.workspaceViewResearch} tra le viste.',
        'Crea una nota con {ui.researchCreateNoteAction} e scegline il tipo: idea, metodologica, scartata o supervisione.',
        'Aggiungi PDF con {ui.researchImportPdfAction} e leggili accanto alle note.',
        'Collega una nota a un PDF o a una pagina, e indica come: la sostiene, la contraddice o la amplia.'
      ],
      tips: ['I collegamenti alle pagine compaiono nel pannello di contesto di quella pagina.']
    },
    referenceDocuments: {
      title: 'Documenti di riferimento',
      summary:
        'Tieni nel progetto PDF, e-book, fogli di calcolo, presentazioni e documenti di testo, e leggili accanto alla pagina.',
      steps: [
        'Nel pannello di contesto scegli {ui.importAttachment}, oppure trascina lì i file.',
        'Scegli un documento: si apre accanto all’editor. I PDF hanno navigazione tra le pagine e zoom, gli e-book i capitoli, i fogli di calcolo i fogli.',
        'Scegli {ui.referenceOpenExternal} per i formati che non si possono mostrare dentro Pecie.'
      ],
      tips: [
        'Ogni file può arrivare a 500 MB. La ricerca trova le parole anche dentro questi documenti.'
      ]
    },
    citations: {
      title: 'Citazioni e bibliografia',
      summary:
        'Cita le fonti con le chiavi di un file di bibliografia; le esportazioni le trasformano in citazioni e bibliografia nello stile scelto.',
      steps: [
        'Tieni le fonti nel progetto, in citations/references.bib (BibTeX) o in un file CSL JSON.',
        'Scegli {ui.markdownCitation} nella barra di formattazione, oppure digita @: Pecie suggerisce le chiavi corrispondenti.',
        'Nel pannello di contesto, {ui.citationProfilesTitle} imposta lo stile di citazione del progetto ed elenca i problemi da risolvere prima dell’esportazione.'
      ],
      tips: ['Il titolo della bibliografia segue la lingua del progetto.']
    },
    timeline: {
      title: 'Linea del tempo e traguardi',
      summary:
        'La linea del tempo elenca le versioni del progetto: punti di salvataggio registrati quando salvi a mano, traguardi a cui dai un nome e ripristini.',
      steps: [
        'Scegli {ui.workspaceViewTimeline} tra le viste.',
        'Scegli {ui.timelineCreateMilestone}, dagli un nome chiaro e, se vuoi, una nota: per esempio “Bozza inviata al relatore”.',
        'Se un evento è segnato come incoerente, scegli {ui.timelineRepair}.'
      ],
      tips: ['Un traguardo richiede almeno una modifica rispetto al precedente.']
    },
    compareRestore: {
      title: 'Confrontare e ripristinare le versioni',
      summary:
        'Confronta una pagina con una versione precedente e recupera l’intera pagina o solo un passaggio.',
      steps: [
        'Scegli {ui.comparePreviousVersion}, dalla linea del tempo o dal pannello di contesto.',
        'Leggi le differenze tra la versione precedente e quella attuale.',
        'Scegli {ui.restoreThisVersion} per recuperare l’intera pagina, oppure seleziona un passaggio e scegli {ui.restoreSelectedText}.'
      ],
      tips: [
        'Il ripristino non cancella mai la cronologia: la versione attuale resta nella linea del tempo.'
      ]
    },
    expertTools: {
      title: 'Strumenti avanzati',
      summary:
        'Per utenti esperti: la cronologia tecnica del progetto, segnalibri sulle versioni, un ripristino guidato dell’intero progetto e i log dell’applicazione.',
      steps: [
        'Attiva {ui.expertModeTitle} in {ui.settings}.',
        'Nel progetto apri {ui.moreActions} e scegli {ui.expertToolsTitle}.',
        'Usa le schede {ui.expertTabHistory}, {ui.expertTabTags}, {ui.expertTabReset} e {ui.expertTabLogs}.'
      ],
      tips: [
        'Il ripristino guidato mostra ogni file che cambia e chiede di digitare il titolo del progetto. Il lavoro non ancora registrato viene prima conservato in un punto di salvataggio.'
      ]
    },
    export: {
      title: 'Esportazione',
      summary:
        'Pecie esporta in PDF, DOCX, ODT, RTF, EPUB, LaTeX, JATS XML, TEI XML, Markdown e testo semplice.',
      steps: [
        'Scegli {ui.export} nell’intestazione.',
        'Scegli il {ui.format} e l’{ui.scope}: {ui.currentDocument} o {ui.wholeProject}.',
        'Controlla il {ui.exportProfile} e il {ui.outputPath}, che Pecie propone a partire dal titolo.',
        'Scegli {ui.startExport}.'
      ],
      tips: [
        'Le pagine che i dettagli escludono dall’esportazione restano fuori.',
        'Se manca qualcosa, il messaggio dice cosa e come rimediare.'
      ]
    },
    exportPreview: {
      title: 'Anteprima prima dell’esportazione',
      summary: 'Guarda il risultato prima che il file venga scritto.',
      steps: [
        'Nella finestra di esportazione attiva {ui.exportPreviewBeforeSave}.',
        'Avvia l’esportazione: prima si apre l’anteprima, pagina per pagina.',
        'Scegli {ui.exportPreviewConfirm} per scrivere il file, oppure {ui.exportPreviewModify} per tornare indietro e cambiare qualcosa.'
      ],
      tips: [
        'La scelta viene ricordata per ogni profilo di esportazione. La modalità di anteprima più leggera disattiva l’anteprima completa.'
      ]
    },
    exportComponents: {
      title: 'Componenti di esportazione',
      summary:
        'I motori che producono i file sono inclusi in Pecie. Alcuni profili facoltativi richiedono componenti aggiuntivi installati sul computer.',
      steps: [
        'Apri {ui.settings} e scegli {ui.exportRuntimeSettingsTitle}.',
        'Leggi quali componenti sono inclusi e quali mancano.',
        'Dopo aver installato un componente, scegli {ui.exportRuntimeRefresh}.'
      ],
      tips: ['Pecie non scarica mai nulla in background.']
    },
    share: {
      title: 'Condividere un progetto in sicurezza',
      summary:
        'Crea un pacchetto del progetto da dare a qualcun altro, e importa i pacchetti che ricevi.',
      steps: [
        'Scegli {ui.shareTitle} nell’intestazione.',
        'Scegli cosa includere: solo la versione attuale, oppure anche le informazioni della linea del tempo, la cronologia completa o alcuni traguardi.',
        'Scegli {ui.sharePreviewAction} per vedere cosa entra e cosa resta fuori, poi {ui.shareCreateAction}.',
        'Per aprire un pacchetto scegli {ui.shareImportAction}, seleziona il file .pe-share e la modalità di importazione.'
      ],
      tips: [
        'Un pacchetto con la cronologia può rendere recuperabile testo che hai cancellato in passato. La revisione della privacy ti avvisa prima di crearlo.'
      ]
    },
    settingsGeneral: {
      title: 'Spazio di lavoro, autore e lingua',
      summary:
        '{ui.settings} contiene le tue preferenze. Aprile dalla schermata iniziale, oppure da {ui.moreActions} dentro un progetto.',
      steps: [
        'Cambia la {ui.workspaceLabel} in cui vengono creati i nuovi progetti.',
        'Aggiorna il profilo autore.',
        'Scegli la {ui.uiLanguage}: italiano, inglese, tedesco, spagnolo, francese, olandese, polacco o portoghese.',
        'Scegli {ui.save} per tenere le modifiche, oppure {ui.cancel} per scartarle.'
      ],
      tips: []
    },
    appearance: {
      title: 'Tema, zoom e carattere',
      summary: 'Regola l’aspetto di Pecie: chiaro o scuro, dimensioni e carattere.',
      steps: [
        'Scegli il {ui.theme}: chiaro, scuro o uguale a quello del sistema.',
        'Scegli lo {ui.uiZoom} per ingrandire o rimpicciolire tutto.',
        'Scegli il {ui.fontPreference}; i caratteri pensati per la leggibilità sono raggruppati insieme.'
      ],
      tips: [
        'Le modifiche si vedono subito mentre scegli; {ui.cancel} riporta l’aspetto precedente.'
      ]
    },
    previewModes: {
      title: 'Modalità di anteprima',
      summary: 'Scegli quanto lavoro fa l’anteprima, in base al tuo computer.',
      steps: [
        'Apri {ui.settings} e scegli {ui.previewSettingsTitle}.',
        'Scegli una {ui.previewModeLabel}: la più leggera per computer meno recenti, quella completa per le anteprime più fedeli.'
      ],
      tips: [
        'La modalità più leggera conserva i segni di fine pagina ma disattiva alcune anteprime, compresa l’anteprima completa dell’esportazione.'
      ]
    },
    privacyData: {
      title: 'Dati e privacy',
      summary: 'Guarda cosa conserva Pecie sul tuo computer e fai pulizia di ciò che non serve.',
      steps: [
        'Apri {ui.settings} e scegli {ui.privacyDashboardTitle}.',
        'Leggi l’elenco: per ogni voce è indicato se può contenere dati sensibili e se si può eliminare.',
        'Avvia una pulizia, per esempio dei log o della cache. Pecie chiede prima conferma.',
        'Prima di disinstallare Pecie, {ui.prepareUninstall} rimuove impostazioni, profilo autore e log.'
      ],
      tips: ['Le pulizie non toccano mai il testo dei tuoi progetti.']
    },
    plugins: {
      title: 'Plugin',
      summary:
        'I plugin aggiungono funzioni a Pecie. Funzionano isolati e ricevono solo i permessi che dichiarano.',
      steps: [
        'Apri {ui.settings} e scegli {ui.pluginManagerTitle}.',
        'Scegli {ui.pluginPackInstall} e apri un file .pe-plugin. Prima di installarlo, Pecie mostra chi lo ha fatto, che cosa può modificare e quando funziona.',
        'Leggi i permessi di ogni plugin, poi attivalo o disattivalo.'
      ],
      tips: [
        'Un plugin con un problema viene elencato con il motivo e non viene caricato.',
        'Dopo un aggiornamento la versione precedente resta disponibile: un pulsante la ripristina.',
        'Se i file di un plugin installato cambiano, Pecie non lo fa più funzionare finché non lo installi di nuovo.'
      ]
    },
    aiAssistants: {
      title: 'Assistenti IA',
      summary:
        'Un assistente come Claude o Codex può lavorare su un progetto tramite MCP, se lo vuoi. Tutto è spento finché non attivi un progetto.',
      steps: [
        'Apri {ui.settings} e scegli {ui.assistantsTitle}.',
        'Accanto al progetto scegli {ui.assistantsRead} o {ui.assistantsWrite}.',
        'In {ui.assistantsConnect} scegli il tuo assistente e copia il testo. Per Claude Code eseguilo in un terminale; per gli altri aggiungilo al loro file di configurazione e riavviali.',
        'Chiedi all’assistente qualcosa sul progetto, per esempio quali pagine sono ancora da rivedere.'
      ],
      tips: [
        'Tutto avviene su questo computer: Pecie non apre connessioni. È l’assistente ad avviare il server di Pecie, anche quando Pecie è chiuso. Quello che legge viene inviato all’azienda che lo gestisce.',
        'Con {ui.assistantsWrite} può aggiungere pagine, cambiarne testo e dettagli, creare traguardi ed esportare con i profili del progetto. Non può eliminare o spostare nulla, né sostituire un file esportato.',
        'La {ui.timelineTitle} tiene una versione di prima della sua prima modifica e una dopo ogni modifica a un testo, così puoi confrontarle e tornare indietro.',
        'Se modifica la pagina che stai scrivendo, il tuo testo resta; la sua versione è nella {ui.timelineTitle}.',
        'Scegli {ui.assistantsOff} e l’assistente perde subito l’accesso.'
      ]
    },
    templatePacks: {
      title: 'Pacchetti di modelli',
      summary:
        'I pacchetti di modelli portano profili di esportazione pronti, con i modelli e gli stili che usano. Arrivano come file .pe-template.',
      steps: [
        'Apri {ui.settings} e scegli {ui.templatePacksTitle}.',
        'Scegli {ui.templatePacksInstall} e seleziona il file .pe-template. Pecie controlla ogni file del pacchetto prima di installarlo.',
        'Se il pacchetto porta strutture di progetto, le trovi tra le schede di {ui.template} quando crei un progetto. Il nuovo progetto ha già i profili e gli stili di testo del pacchetto.',
        'Con un progetto aperto, scegli {ui.templatePacksAddToProject}: i profili del pacchetto vengono copiati nel progetto e compaiono in {ui.export}.',
        'Se il pacchetto porta stili di testo, metti il cursore in un paragrafo o seleziona delle parole e scegli uno stile da {ui.markdownStyle} nella barra di formattazione. {ui.markdownStyleNone} lo toglie. Gli stili arrivano anche nelle esportazioni per Word, LibreOffice, PDF, web ed e-book.',
        'Dopo un aggiornamento, il pulsante con il numero della versione precedente la ripristina; {ui.templatePacksRemove} toglie il pacchetto da Pecie.',
        'Per controllare da chi viene un pacchetto, scegli {ui.publisherKeysAdd} in {ui.publisherKeysTitle}, seleziona il file della chiave ricevuto dall’editore e confronta il codice mostrato con quello dell’editore.',
        'Se il computer è gestito da un’organizzazione, qui trovi le sue regole: quali pacchetti e plugin sono ammessi e quali editori sono fidati per tutti.'
      ],
      tips: [
        'Un pacchetto può portare il foglio, le intestazioni e gli stili dei file PDF, DOCX e ODT, e anche un modello per il testo semplice.',
        'Un pacchetto può anche impaginare il PDF pagina per pagina: copertina, indice, testatine, pagine di apertura dei capitoli e codici QR, compilati con i dati del progetto.',
        'Un pacchetto con file mancanti, modificati o non sicuri viene rifiutato, e ciò che è già installato resta com’era.'
      ]
    },
    expertMode: {
      title: 'Modalità esperto',
      summary:
        'La modalità esperto sblocca gli strumenti avanzati. È spenta all’inizio e si può spegnere di nuovo in qualsiasi momento.',
      steps: [
        'Apri {ui.settings} e scegli {ui.expertModeTitle}.',
        'Scegli {ui.expertModeToggle} e salva.'
      ],
      tips: [
        'Ogni strumento mostra il suo livello di rischio, e le azioni delicate chiedono sempre conferma.'
      ]
    },
    helpAndSupport: {
      title: 'Aiuto, segnalazione dei problemi e sostegno',
      summary:
        'Questa guida, i tour guidati, le segnalazioni dei problemi e il progetto dietro Pecie.',
      steps: [
        'Apri {ui.guideCenterTitle} in qualsiasi momento: contiene questo manuale, i tour guidati, la guida Markdown e le scorciatoie.',
        'Per segnalare un problema apri {ui.settings} e scegli {ui.sendBugReport}: si apre il programma di posta con il log allegato quando è possibile.',
        '{ui.info} mostra la versione di Pecie.'
      ],
      tips: [
        'Pecie è gratuito. Una volta al mese un breve invito chiede se vuoi sostenerlo; puoi sempre chiuderlo.'
      ]
    }
  },
  markdown: {
    intro: [
      'Le pagine di Pecie sono testo semplice scritto in Markdown: pochi segni come # o ** dicono cos’è un titolo, cos’è in grassetto, cos’è un elenco. Puoi scrivere i segni a mano o lasciarli scrivere alla barra di formattazione.',
      'Ogni esempio mostra a sinistra cosa scrivi e a destra il risultato. Seleziona un esempio per copiarlo.'
    ],
    sections: [
      {
        title: 'Sintassi di base',
        intro: 'Questi segni funzionano ovunque: nell’anteprima e in ogni formato di esportazione.',
        items: [
          {
            title: 'Titoli',
            description:
              'Da uno a sei # seguiti da uno spazio. I titoli costruiscono l’indice della pagina e il sommario delle esportazioni.',
            snippet: '# Titolo del capitolo\n## Sezione\n### Sottosezione'
          },
          {
            title: 'Paragrafi e a capo',
            description:
              'Lascia una riga vuota tra i paragrafi. Un singolo a capo resta dentro lo stesso paragrafo.',
            snippet: 'Primo paragrafo, su una riga.\n\nSecondo paragrafo,\nche continua qui.'
          },
          {
            title: 'Grassetto e corsivo',
            description:
              'Due asterischi per il grassetto, un trattino basso o un asterisco per il corsivo. Si possono combinare.',
            snippet: '**testo in grassetto**\n_testo in corsivo_\n**_grassetto e corsivo_**'
          },
          {
            title: 'Elenchi',
            description:
              'Un trattino e uno spazio aprono un punto elenco; un numero e un punto un elenco numerato. Rientra di quattro spazi per annidare.',
            snippet:
              '- Primo punto\n- Secondo punto\n    - Dettaglio\n\n1. Primo passo\n2. Secondo passo'
          },
          {
            title: 'Citazioni',
            description:
              'Inizia la riga con > per mettere in evidenza un passaggio come citazione.',
            snippet: '> Scrivere è riscrivere.'
          },
          {
            title: 'Link',
            description:
              'Le parole da mostrare tra parentesi quadre, l’indirizzo tra parentesi tonde.',
            snippet: '[Sito del progetto](https://example.com)\n<https://example.com>'
          },
          {
            title: 'Immagini',
            description:
              'Come un link con ! davanti. Le parole tra parentesi descrivono l’immagine a chi non può vederla. La barra di formattazione copia l’immagine nel progetto al posto tuo.',
            snippet: '![Copertina della prima edizione](assets/images/cover.png)',
            rendered: false
          },
          {
            title: 'Separatore',
            description:
              'Tre trattini su una riga a sé tracciano una linea tra due parti del testo.',
            snippet: 'Fine della prima parte.\n\n---\n\nInizio della seconda parte.'
          }
        ]
      },
      {
        title: 'Sintassi estesa',
        intro:
          'Molto diffusa e supportata dalle esportazioni di Pecie. Alcuni segni dipendono dal formato finale: controlla l’anteprima di esportazione.',
        items: [
          {
            title: 'Note a piè di pagina',
            description:
              'Un richiamo nel testo e la nota più sotto, dopo una riga vuota. Le esportazioni numerano le note al posto tuo.',
            snippet: 'Come mostra l’archivio[^1].\n\n[^1]: Archivio comunale, faldone 12.'
          },
          {
            title: 'Tabelle',
            description:
              'Celle separate da |, e una riga di trattini sotto l’intestazione. I due punti fissano l’allineamento. La barra di formattazione costruisce la tabella al posto tuo.',
            snippet:
              '| Capitolo | Parole | Stato |\n| :--- | ---: | :---: |\n| Uno | 3200 | Definitivo |\n| Due | 1850 | Bozza |'
          },
          {
            title: 'Liste di controllo',
            description:
              'Un elenco con [ ] o [x] all’inizio di ogni voce. Utile per revisioni e cose da fare.',
            snippet:
              '- [x] Bozza finita\n- [ ] Controllare le citazioni\n- [ ] Rileggere ad alta voce'
          },
          {
            title: 'Barrato, evidenziato e sottolineato',
            description:
              'Due tilde barrano il testo, due segni di uguale lo evidenziano. Il sottolineato non ha un segno Markdown: Pecie lo scrive come <u>.',
            snippet: '~~testo tolto~~\n==testo evidenziato==\n<u>testo sottolineato</u>',
            rendered: false
          },
          {
            title: 'Apice e pedice',
            description: 'Tra accenti circonflessi per l’apice, tra tilde singole per il pedice.',
            snippet: 'E = mc^2^\nH~2~O',
            rendered: false
          },
          {
            title: 'Codice',
            description:
              'Apici inversi per un breve pezzo di codice dentro una frase; tre apici inversi su righe a sé per un blocco. Aggiungi la lingua dopo gli apici di apertura.',
            snippet: 'Esegui prima `npm install`.\n\n```json\n{ "title": "Il mio libro" }\n```'
          },
          {
            title: 'Mostrare un segno così com’è',
            description:
              'Metti una barra rovesciata prima di un segno per mostrarlo invece di usarlo per formattare.',
            snippet: '\\*non corsivo\\*\n\\# non è un titolo'
          }
        ]
      },
      {
        title: 'Solo in Pecie',
        intro:
          'Segni che Pecie aggiunge al Markdown per collegamenti, citazioni, caratteri e disegni.',
        items: [
          {
            title: 'Collegamenti tra pagine',
            description:
              'Il titolo di un’altra pagina del progetto tra doppie parentesi quadre. Dopo una | puoi scrivere altre parole da mostrare.',
            snippet: 'Vedi [[Capitolo 2]] e [[Note sulle fonti|i miei appunti]].',
            rendered: false
          },
          {
            title: 'Citazioni bibliografiche',
            description:
              '@ seguito dalla chiave di una fonte della bibliografia, tra parentesi quadre. Le esportazioni scrivono la citazione nello stile scelto.',
            snippet: 'È cosa nota [@smith2020, p. 12].',
            rendered: false
          },
          {
            title: 'Carattere di un passaggio',
            description:
              'La barra di formattazione scrive questo segno quando scegli un carattere per le parole selezionate. Le esportazioni in PDF conservano il carattere.',
            snippet: '[una voce diversa]{.font-lora}'
          },
          {
            title: 'Diagrammi',
            description:
              'Un blocco di codice segnato mermaid diventa un diagramma nell’anteprima e nelle esportazioni. La barra di formattazione inserisce un esempio pronto.',
            snippet: '```mermaid\nflowchart LR\n  Idea --> Bozza --> Revisione\n```',
            rendered: false
          }
        ]
      }
    ],
    notes: [
      'Titoli, elenchi, link, citazioni, note, tabelle e blocchi di codice appaiono corretti in ogni formato di esportazione.',
      'Evidenziato, apice, pedice e liste di controllo dipendono dal formato: controlla l’anteprima prima dell’esportazione finale.'
    ]
  },
  shortcuts: {
    note: 'Su macOS usa Cmd dove questo elenco dice Ctrl.',
    editingTitle: 'Scrittura e formattazione',
    structureTitle: 'Struttura e navigazione',
    labels: {
      save: 'Salva e registra un punto di salvataggio',
      heading: 'Titolo',
      bold: 'Grassetto',
      italic: 'Corsivo',
      underline: 'Sottolineato',
      strikethrough: 'Barrato',
      bullets: 'Elenco puntato',
      numbered: 'Elenco numerato',
      checklist: 'Lista di controllo',
      quote: 'Citazione',
      link: 'Link',
      image: 'Inserisci immagine',
      citation: 'Citazione bibliografica',
      footnote: 'Nota a piè di pagina',
      inlineCode: 'Codice in linea',
      codeBlock: 'Blocco di codice',
      highlight: 'Evidenziato',
      superscript: 'Apice',
      subscript: 'Pedice',
      table: 'Inserisci tabella',
      structureMove: 'Elemento precedente o successivo nella struttura',
      structureFirstLast: 'Primo o ultimo elemento',
      structureOpenClose: 'Apri o chiudi una cartella',
      structureOpenPage: 'Apri la pagina selezionata',
      structureReorder: 'Sposta l’elemento selezionato',
      structureDelete: 'Elimina l’elemento selezionato',
      leaveFocus: 'Esci dalla modalità concentrazione, chiudi una finestra'
    },
    keyNames: {
      Ctrl: 'Ctrl',
      Shift: 'Maiusc',
      Alt: 'Alt',
      Home: 'Inizio',
      End: 'Fine',
      Enter: 'Invio',
      Delete: 'Canc',
      Escape: 'Esc'
    }
  }
}
