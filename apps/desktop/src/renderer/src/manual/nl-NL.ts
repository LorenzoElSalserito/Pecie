import type { ManualContent } from './structure'

/** De handleiding in het Nederlands. */
export const manualNlNL: ManualContent = {
  intro:
    'Alle functies van Pecie, hoofdstuk voor hoofdstuk: waarvoor ze dienen, hoe je ze gebruikt en wat handig is om te weten.',
  searchLabel: 'Zoeken in de handleiding',
  searchEmpty: 'Geen onderwerp past bij je zoekopdracht.',
  chaptersLabel: 'Hoofdstukken',
  stepsHeading: 'Zo doe je het',
  tipsHeading: 'Goed om te weten',
  chapters: {
    start: {
      title: 'Aan de slag',
      intro: 'Stel Pecie één keer in, maak je eerste project en vind je projecten terug.'
    },
    writing: {
      title: 'Schrijven',
      intro: 'De editor, zijn hulpmiddelen en alles wat helpt bij het schrijven van een pagina.'
    },
    organizing: {
      title: 'Het project ordenen',
      intro:
        'Geef het project een structuur, beschrijf elke pagina en bekijk het werk vanuit verschillende hoeken.'
    },
    research: {
      title: 'Onderzoek en bronnen',
      intro: "Houd notities, pdf's, naslagdocumenten en bronvermeldingen naast de tekst."
    },
    history: {
      title: 'Geschiedenis en versies',
      intro:
        'Elke opgeslagen versie blijft beschikbaar: vergelijk, haal terug en markeer de belangrijke momenten.'
    },
    output: {
      title: 'Exporteren en delen',
      intro: 'Maak van het project kant-en-klare bestanden, of geef het veilig aan iemand anders.'
    },
    settings: {
      title: 'Instellingen en hulp',
      intro: 'Pas Pecie aan je manier van werken aan en houd je lokale gegevens op orde.'
    }
  },
  topics: {
    firstRun: {
      title: 'De eerste keer starten',
      summary:
        'De eerste keer dat je Pecie opent, vraagt een korte instelling waar je projecten moeten komen en wie je bent. Beide kun je later wijzigen in {ui.settings}.',
      steps: [
        'Kies de {ui.workspaceLabel}: daar worden nieuwe projecten gemaakt.',
        'Vul je auteursprofiel in. {ui.authorName} is verplicht; functie, instelling en afdeling zijn optioneel.',
        'Kies de taal van de interface en het thema en bevestig. Pecie opent het startscherm.'
      ],
      tips: [
        'Pecie start in de taal van je systeem als dat een van de acht talen is die het spreekt.',
        "Het auteursprofiel wordt in elk project hergebruikt, bijvoorbeeld op titelpagina's."
      ]
    },
    createProject: {
      title: 'Een project maken',
      summary:
        "Een project is een map die eindigt op .pe en je pagina's, notities, bijlagen en geschiedenis bevat. Je maakt het op het startscherm.",
      steps: [
        'Typ de {ui.projectTitle}. Pecie stelt daarmee de mapnaam voor.',
        'Kies een {ui.template} uit de kaarten; het paneel rechts legt uit wat elk sjabloon voorbereidt.',
        'Kies de {ui.projectLanguage}: paginatitels en begintekst van het project worden in die taal geschreven.',
        'Controleer de {ui.destinationDirectory}, wijzig die zo nodig met {ui.browse} en kies dan {ui.startWriting}.'
      ],
      tips: [
        'De taal van het project kan verschillen van die van de interface: je kunt in het Pools schrijven met Pecie in het Nederlands.',
        'Alles blijft op je computer. Er wordt niets online verstuurd.'
      ]
    },
    templates: {
      title: 'Sjablonen',
      summary:
        'Elk sjabloon begint het project met een structuur voor een soort werk: leeg project, scriptie, wetenschappelijk artikel, boek of essay, handleiding, tijdschrift, artikel, videoscript of scenario.',
      steps: [
        'Lees de kaart van een sjabloon: “Geschikt voor”, “Beginstructuur” en “Wat het voorbereidt” beschrijven het.',
        'Kies het sjabloon dat er het dichtst bij ligt. Elke pagina en map die het maakt, kun je hernoemen, verplaatsen of verwijderen.',
        'Vul de velden tussen vierkante haken in, zoals [Afdeling], op de titelpagina of in het projectblad.'
      ],
      tips: [
        'Elk sjabloon bevat een schrijfhub voor notities en werkmateriaal dat niet wordt geëxporteerd.',
        "Pagina's die je later toevoegt, beginnen ook in de taal van het project."
      ]
    },
    openProjects: {
      title: 'Projecten openen en recente projecten',
      summary: 'Het startscherm toont je recente projecten en opent elke andere projectmap.',
      steps: [
        'Kies een recent project, of {ui.quickResume} om naar het laatste terug te gaan.',
        'Om een project te openen dat niet in de lijst staat, kies je {ui.openExisting} en daarna de .pe-map.',
        'Haal een project uit de lijst met de knop ernaast. De map blijft onaangeroerd.'
      ],
      tips: [
        'Een recent project waarvan de map is verplaatst of verwijderd, wordt als niet beschikbaar gemarkeerd, met de reden.',
        'In een project biedt {ui.moreActions} de opties {ui.openAnotherProject} en {ui.newProject}.'
      ]
    },
    manageProjects: {
      title: 'Projecten archiveren, terugzetten en verwijderen',
      summary:
        'Met {ui.manageProjects} houd je de lijst met actieve projecten kort zonder iets te verliezen.',
      steps: [
        'Kies op het startscherm {ui.manageProjects}.',
        'Kies {ui.archiveProject} om een project uit de actieve lijst te halen; {ui.restoreProject} zet het terug.',
        'Kies {ui.deleteProject} alleen om de projectmap van de schijf te wissen. Pecie vraagt eerst om bevestiging.'
      ],
      tips: [
        "Verwijderen wist alle pagina's, bijlagen en de geschiedenis van het project en kan niet ongedaan worden gemaakt. Archiveer het als je twijfelt."
      ]
    },
    recoverProject: {
      title: 'Een beschadigd project redden',
      summary:
        'Als de bestanden die een project beschrijven ontbreken of onleesbaar zijn, legt Pecie uit wat er mis is en kan het je teksten opnieuw opbouwen in een nieuw project.',
      steps: [
        'Open het project zoals altijd. Opent het niet, dan toont een venster de gevonden problemen.',
        'Kies {ui.recoveryAction}. Pecie maakt naast het beschadigde project een nieuw project met de teksten uit docs/ en research/.',
        'Open het nieuwe project en lees het herstelverslag: het vermeldt wat wel en wat niet is hersteld.'
      ],
      tips: [
        'De beschadigde map wordt nooit gewijzigd, dus je kunt nog andere manieren proberen om hem te redden.'
      ]
    },
    editor: {
      title: 'De werkruimte',
      summary:
        'In een project heeft het venster drie delen: de structuur links, de editor in het midden en het contextpaneel rechts.',
      steps: [
        'Selecteer een pagina in de structuur om die in de editor te openen.',
        'Gebruik {ui.showStructure} en {ui.showContextPanel} om de zijpanelen te tonen of te verbergen als je meer ruimte nodig hebt.',
        'Wissel van weergave met de tabbladen bovenaan: {ui.workspaceViewEditor}, {ui.workspaceViewResearch}, {ui.workspaceViewTimeline}, {ui.workspaceViewOutliner}, {ui.workspaceViewCorkboard} en {ui.workspaceViewScrivenings}.'
      ],
      tips: [
        '{ui.backToProjects} brengt je terug naar het startscherm; je werk wordt eerst opgeslagen.'
      ]
    },
    formatting: {
      title: 'Tekst opmaken',
      summary:
        "Pagina's schrijf je in Markdown: gewone tekst met lichte tekens voor koppen, nadruk en lijsten. De opmaakbalk zet de tekens voor je.",
      steps: [
        'Selecteer een paar woorden, of zet de cursor waar je wilt schrijven.',
        'Kies een knop in de opmaakbalk: kop, vet, cursief, lijsten, citaat, link, voetnoot, tabel en meer.',
        'Of gebruik het toetsenbord: elke knop toont zijn sneltoets, zoals Ctrl+B voor vet (Cmd+B op macOS).'
      ],
      tips: [
        'Het onderdeel {ui.guideCenterSectionMarkdown} van deze gids toont elk teken met een voorbeeld om te kopiëren.'
      ]
    },
    editorViews: {
      title: 'Schrijven, voorbeeld of allebei',
      summary:
        'De editor toont de tekst zoals je hem schrijft, zoals hij eruit zal zien, of allebei naast elkaar.',
      steps: [
        'Kies {ui.editorViewWrite} om de Markdown-tekst te schrijven.',
        'Kies {ui.editorViewPreview} om de opgemaakte pagina te lezen, met afbeeldingen, tabellen en diagrammen.',
        'Kies {ui.editorViewSplit} om aan de ene kant te schrijven en aan de andere kant het resultaat te zien.'
      ],
      tips: ['In het voorbeeld opent een link naar een andere pagina die pagina.']
    },
    saving: {
      title: 'Opslaan',
      summary:
        'Pecie slaat je pagina vanzelf op terwijl je schrijft. Handmatig opslaan legt bovendien een versie vast in de tijdlijn.',
      steps: [
        'Schrijf: na een korte pauze wordt de pagina automatisch opgeslagen.',
        'Kies {ui.saveNow} of druk op Ctrl+S (Cmd+S op macOS) als je een punt bereikt dat je wilt bewaren: Pecie slaat op en maakt een herstelpunt.',
        'Let op de statusbalk: die meldt niet-opgeslagen wijzigingen en wanneer de pagina is opgeslagen.'
      ],
      tips: [
        'Als opslaan mislukt, blijft je tekst in de editor en zegt Pecie waarom. Er gaat niets verloren.'
      ]
    },
    focusModes: {
      title: 'Focusmodus en typemachinemodus',
      summary: 'Twee manieren om je aandacht bij de tekst te houden.',
      steps: [
        'Kies {ui.focusMode} in de statusbalk: de zijpanelen verdwijnen en de tekst staat in het midden. Druk op Esc om de modus te verlaten.',
        'Kies {ui.typewriterMode}: de regel waarin je schrijft, blijft dicht bij het midden van het scherm.'
      ],
      tips: ['Je kunt beide modi tegelijk gebruiken.']
    },
    wordGoal: {
      title: 'Woorden tellen en doelen',
      summary:
        'De statusbalk telt de woorden van de pagina. Je kunt elke pagina een doel geven en je voortgang volgen.',
      steps: [
        'Kies {ui.setWordGoal} in de statusbalk.',
        'Typ het aantal woorden dat je wilt halen en sla het doel op.',
        'De statusbalk toont hoe ver je bent; je kunt het doel altijd wijzigen of wissen.'
      ],
      tips: ['Het contextpaneel toont ook de woorden die je in de huidige sessie hebt geschreven.']
    },
    fonts: {
      title: 'Lettertypen',
      summary:
        'Eén lettertype geldt voor de hele interface en als standaardlettertype van je documenten. Delen van een pagina kunnen een ander lettertype krijgen, zoals in een tekstverwerker.',
      steps: [
        'Open {ui.settings} en kies {ui.fontPickerChange} onder {ui.fontPreference}. Zoek of blader per soort en bevestig.',
        'Om het lettertype van een passage te wijzigen, selecteer je die en kies je een lettertype bij {ui.markdownFont} in de opmaakbalk.',
        'Kies {ui.markdownFontDefault} om de passage weer het standaardlettertype te geven.'
      ],
      tips: [
        'Alle lettertypen zitten in Pecie en pdf-exports sluiten ze in: de pdf ziet er op elke computer hetzelfde uit.',
        'DOCX-, ODT- en HTML-exports behouden de tekst, maar niet het lettertype van afzonderlijke passages.'
      ]
    },
    images: {
      title: 'Afbeeldingen',
      summary: 'Afbeeldingen worden naar het project gekopieerd en reizen zo met het project mee.',
      steps: [
        'Kies {ui.markdownImage} in de opmaakbalk en een PNG-, JPG-, WebP- of GIF-bestand.',
        'Schrijf de {ui.imageDialogAltText}: die beschrijft de afbeelding voor wie hem niet kan zien.',
        'Kies {ui.imageDialogConfirm}. De afbeelding verschijnt in het voorbeeld en in exports.'
      ],
      tips: [
        'Gebruikt een pagina afbeeldingen uit mappen buiten het project, dan biedt Pecie {ui.externalImagesAction} aan, zodat het project compleet blijft.',
        'Dezelfde afbeelding die je twee keer invoegt, wordt maar één keer bewaard.'
      ]
    },
    visualBlocks: {
      title: 'Diagrammen, mindmaps en grafieken',
      summary:
        'Pecie tekent diagrammen, mindmaps en grafieken op basis van een korte tekstbeschrijving in de pagina.',
      steps: [
        'Kies {ui.visualBlocksMermaid}, {ui.visualBlocksMarkmap} of {ui.visualBlocksChart} in de opmaakbalk.',
        'Pas het voorbeeld aan dat Pecie invoegt: namen, stappen, waarden.',
        'Open het voorbeeld om de tekening te zien. Exports nemen haar op als afbeelding.'
      ],
      tips: [
        'Bijschriften onder diagrammen volgen in voorbeelden en exports de taal van het project.'
      ]
    },
    pageLinks: {
      title: "Links tussen pagina's",
      summary:
        'Schrijf de titel van een andere pagina tussen dubbele vierkante haken om ernaar te linken.',
      steps: [
        'Typ [[Paginatitel]] in de tekst. Wil je andere woorden tonen, schrijf dan [[Paginatitel|getoonde tekst]].',
        'Kies in het voorbeeld de link om die pagina te openen, met muis of toetsenbord.',
        "Open het contextpaneel: {ui.backlinksTitle} toont de pagina's en notities die naar de pagina linken die je leest."
      ],
      tips: [
        'Een link naar een pagina die niet bestaat, wordt als ontbrekend gemarkeerd: maak een pagina met die titel om hem af te maken.',
        'Voordat je een pagina verwijdert, zegt Pecie hoeveel links ernaartoe niet meer zullen werken.'
      ]
    },
    pageOutline: {
      title: 'Opbouw van de pagina',
      summary:
        'De koppen van de pagina vormen een overzicht waarmee je door lange teksten beweegt.',
      steps: [
        'Schrijf koppen met #, ## enzovoort.',
        'Open {ui.documentOutline} in het contextpaneel.',
        'Kies een kop om ernaartoe te springen, in de editor of in het voorbeeld.'
      ],
      tips: []
    },
    pageMarkers: {
      title: 'Pagina-einden',
      summary:
        "Voor formaten met pagina's, zoals pdf, kan Pecie tonen waar elke pagina waarschijnlijk eindigt.",
      steps: [
        'Kies {ui.showPageMarkers} in de statusbalk.',
        "Lees de markeringen in het voorbeeld: ze schatten waar de pagina's afbreken."
      ],
      tips: [
        "De markeringen zijn een schatting: de uiteindelijke opmaak hangt af van de export. Formaten zonder vaste pagina's, zoals EPUB, hebben ze niet."
      ]
    },
    structure: {
      title: 'De structuur van het project',
      summary:
        "De structuur links bevat pagina's en mappen in leesvolgorde. Mappen groeperen pagina's; pagina's bevatten de tekst.",
      steps: [
        'Kies {ui.newNode}, geef aan of het een pagina of een map is, geef een titel en kies de plaats.',
        'Een nieuwe pagina kan leeg beginnen, vanuit een model (hoofdstuk, notities, scène) of als kopie van een andere pagina ({ui.newNodeContentSourceDuplicate}).',
        "Sleep pagina's en mappen om ze te herschikken of naar een andere map te verplaatsen.",
        'Gebruik {ui.binderMoveInto} en {ui.binderMoveOut} om zonder slepen van map te wisselen, en {ui.deleteNode} om na bevestiging te verwijderen.'
      ],
      tips: [
        "Een map verwijderen verwijdert ook de pagina's erin. Pecie toont hoeveel het er zijn voordat je bevestigt."
      ]
    },
    structureKeyboard: {
      title: 'De structuur met het toetsenbord',
      summary: 'Alles in de structuur werkt zonder muis.',
      steps: [
        'Pijl omhoog en omlaag gaan van item naar item; Home en End gaan naar het eerste en het laatste.',
        'Pijl rechts opent een map, pijl links sluit hem of gaat naar de bovenliggende map.',
        'Enter opent de geselecteerde pagina in de editor.',
        'Alt met de pijltoetsen verplaatst het item: omhoog, omlaag, in de map erboven of uit zijn map. Delete verwijdert het na bevestiging.'
      ],
      tips: []
    },
    pageDetails: {
      title: 'Paginadetails',
      summary:
        'Elke pagina kan een status, tags, een korte samenvatting en een keuze voor de export hebben.',
      steps: [
        'Open {ui.pageDetailsTitle} in het contextpaneel.',
        'Kies de status: Concept, Bezig, Nakijken of Definitief.',
        "Voeg {ui.pageDetailsTags} toe, gescheiden door komma's, en schrijf een {ui.pageDetailsSummary}.",
        "Zet {ui.pageDetailsIncludeInExport} uit voor pagina's die buiten het afgewerkte document moeten blijven."
      ],
      tips: ['Het overzicht, het prikbord en de zoekfunctie gebruiken deze gegevens.']
    },
    writingHub: {
      title: 'Schrijfhub en notities',
      summary:
        'De schrijfhub verzamelt notities, kladjes, bronnen en bijlagen. Ze ondersteunen je werk en worden niet geëxporteerd.',
      steps: [
        'Open de map van de schrijfhub in de structuur en voeg notities toe zoals elke andere pagina.',
        'Om een notitie in een pagina te gebruiken, sleep je haar van de structuur naar de editor: de tekst wordt ingevoegd waar je haar loslaat.',
        'Bewaar bestanden en documenten in het project met {ui.importAttachment}.'
      ],
      tips: []
    },
    outliner: {
      title: 'Overzicht',
      summary:
        "Een tabel van alle pagina's met hun status, tags, laatste wijziging en exportkeuze.",
      steps: [
        'Kies {ui.workspaceViewOutliner} bij de weergaven.',
        "Bekijk het project in één oogopslag en zie welke pagina's nog werk nodig hebben.",
        'Kies een titel om de pagina te selecteren; kies hem nog eens om haar in de editor te openen.'
      ],
      tips: []
    },
    corkboard: {
      title: 'Prikbord',
      summary:
        'Elke pagina als een kaart met haar samenvatting, zoals systeemkaartjes op een prikbord.',
      steps: [
        'Kies {ui.workspaceViewCorkboard} bij de weergaven.',
        'Lees de samenvattingen om de lijn van het werk te controleren.',
        'Kies een kaart om de pagina te selecteren; kies haar nog eens om de pagina te openen.'
      ],
      tips: [
        'Een kaart zonder samenvatting verwijst naar de paginadetails, waar je er een kunt schrijven.'
      ]
    },
    scrivenings: {
      title: 'Doorlopende tekst',
      summary: "Lees en bewerk meerdere pagina's na elkaar, als één tekst.",
      steps: [
        'Kies {ui.workspaceViewScrivenings} bij de weergaven.',
        "Kies de pagina's: {ui.scriveningsSelectAll}, {ui.scriveningsUseBinderSelection}, of vink ze een voor een aan.",
        'Bewerk elke pagina rechtstreeks: elke pagina wordt in haar eigen bestand opgeslagen, vanzelf of met Ctrl+S.',
        'Kies {ui.scriveningsOpenInEditor} om met alle hulpmiddelen van de editor aan één pagina verder te werken.'
      ],
      tips: []
    },
    search: {
      title: 'Zoeken, filters en bewaarde zoekopdrachten',
      summary:
        "Zoeken vindt woorden in titels, pagina's, notities, namen van bijlagen en de tekst van naslagdocumenten.",
      steps: [
        'Kies {ui.globalSearchTitle} in het structuurpaneel en typ wat je zoekt.',
        'Verfijn de resultaten met de {ui.searchFiltersLegend}: tag, status, soort, wijzigingsdatum of wijzigingen na een mijlpaal.',
        'Kies {ui.savedSearchSave} om een zoekopdracht te bewaren die je vaak gebruikt; die wordt in het project opgeslagen.'
      ],
      tips: ['Kies een resultaat om de pagina of het document te openen waarin het is gevonden.']
    },
    researchView: {
      title: 'De weergave Onderzoek',
      summary:
        "Een ruimte voor onderzoeksnotities en pdf's, gekoppeld aan het manuscript maar buiten de exports gehouden.",
      steps: [
        'Kies {ui.workspaceViewResearch} bij de weergaven.',
        'Maak een notitie met {ui.researchCreateNoteAction} en kies het soort: idee, methodologisch, verworpen of begeleiding.',
        "Voeg pdf's toe met {ui.researchImportPdfAction} en lees ze naast je notities.",
        'Koppel een notitie aan een pdf of een pagina en geef aan hoe: ze ondersteunt, weerspreekt of breidt uit.'
      ],
      tips: ["Koppelingen met pagina's verschijnen in het contextpaneel van die pagina."]
    },
    referenceDocuments: {
      title: 'Naslagdocumenten',
      summary:
        "Bewaar pdf's, e-books, spreadsheets, presentaties en tekstdocumenten in het project en lees ze naast je pagina.",
      steps: [
        'Kies in het contextpaneel {ui.importAttachment}, of sleep de bestanden daarheen.',
        "Kies een document: het opent naast de editor. Pdf's hebben paginanavigatie en zoom, e-books hoofdstukken, spreadsheets bladen.",
        'Kies {ui.referenceOpenExternal} voor formaten die Pecie zelf niet kan tonen.'
      ],
      tips: ['Elk bestand mag tot 500 MB groot zijn. Zoeken vindt ook woorden in deze documenten.']
    },
    citations: {
      title: 'Bronvermeldingen en literatuurlijst',
      summary:
        'Verwijs naar je bronnen met sleutels uit een bibliografiebestand; exports maken er bronvermeldingen en een literatuurlijst van in de gekozen stijl.',
      steps: [
        'Bewaar je bronnen in het project, in citations/references.bib (BibTeX) of in een CSL JSON-bestand.',
        'Kies {ui.markdownCitation} in de opmaakbalk, of typ @: Pecie stelt passende sleutels voor.',
        'In het contextpaneel stelt {ui.citationProfilesTitle} de citeerstijl van het project in en toont het problemen die je vóór de export moet oplossen.'
      ],
      tips: ['De titel van de literatuurlijst volgt de taal van het project.']
    },
    timeline: {
      title: 'Tijdlijn en mijlpalen',
      summary:
        'De tijdlijn toont de versies van het project: herstelpunten van handmatig opslaan, mijlpalen die je een naam geeft en terugzettingen.',
      steps: [
        'Kies {ui.workspaceViewTimeline} bij de weergaven.',
        'Kies {ui.timelineCreateMilestone}, geef een duidelijke naam en desgewenst een notitie, bijvoorbeeld “Concept naar de begeleider gestuurd”.',
        'Is een gebeurtenis als inconsistent gemarkeerd, kies dan {ui.timelineRepair}.'
      ],
      tips: ['Een mijlpaal vraagt minstens één wijziging sinds de vorige.']
    },
    compareRestore: {
      title: 'Versies vergelijken en terugzetten',
      summary:
        'Vergelijk een pagina met een eerdere versie en haal de hele pagina of alleen een passage terug.',
      steps: [
        'Kies {ui.comparePreviousVersion}, vanuit de tijdlijn of het contextpaneel.',
        'Lees de verschillen tussen de eerdere en de huidige versie.',
        'Kies {ui.restoreThisVersion} om de hele pagina terug te halen, of selecteer een passage en kies {ui.restoreSelectedText}.'
      ],
      tips: ['Terugzetten wist nooit de geschiedenis: de huidige versie blijft in de tijdlijn.']
    },
    expertTools: {
      title: 'Experthulpmiddelen',
      summary:
        'Voor gevorderde gebruikers: de technische geschiedenis van het project, markeringen bij versies, een begeleide terugzetting van het hele project en de logboeken van de app.',
      steps: [
        'Schakel de {ui.expertModeTitle} in bij {ui.settings}.',
        'Open in het project {ui.moreActions} en kies {ui.expertToolsTitle}.',
        'Gebruik de tabbladen {ui.expertTabHistory}, {ui.expertTabTags}, {ui.expertTabReset} en {ui.expertTabLogs}.'
      ],
      tips: [
        'Het begeleid terugzetten toont elk bestand dat verandert en vraagt je de projecttitel te typen. Werk dat nog niet is vastgelegd, wordt eerst in een herstelpunt bewaard.'
      ]
    },
    export: {
      title: 'Exporteren',
      summary:
        'Pecie exporteert naar PDF, DOCX, ODT, RTF, EPUB, LaTeX, JATS XML, TEI XML, Markdown en platte tekst.',
      steps: [
        'Kies {ui.export} in de kopbalk.',
        'Kies het {ui.format} en het {ui.scope}: {ui.currentDocument} of {ui.wholeProject}.',
        'Controleer het {ui.exportProfile} en het {ui.outputPath}, dat Pecie op basis van de titel voorstelt.',
        'Kies {ui.startExport}.'
      ],
      tips: [
        "Pagina's die volgens hun details niet worden geëxporteerd, blijven erbuiten.",
        'Ontbreekt er iets, dan zegt de melding wat en hoe je het oplost.'
      ]
    },
    exportPreview: {
      title: 'Voorbeeld vóór het exporteren',
      summary: 'Zie het resultaat voordat het bestand wordt geschreven.',
      steps: [
        'Zet in het exportvenster {ui.exportPreviewBeforeSave} aan.',
        'Start de export: eerst opent het voorbeeld, pagina voor pagina.',
        'Kies {ui.exportPreviewConfirm} om het bestand te schrijven, of {ui.exportPreviewModify} om terug te gaan en iets te wijzigen.'
      ],
      tips: [
        'De keuze wordt per exportprofiel onthouden. De lichtste voorbeeldmodus zet het volledige voorbeeld uit.'
      ]
    },
    exportComponents: {
      title: 'Exportonderdelen',
      summary:
        "De programma's die de bestanden maken, zitten in Pecie. Sommige optionele profielen hebben extra onderdelen nodig die op de computer zijn geïnstalleerd.",
      steps: [
        'Open {ui.settings} en kies {ui.exportRuntimeSettingsTitle}.',
        'Lees welke onderdelen inbegrepen zijn en welke ontbreken.',
        'Kies na het installeren van een onderdeel {ui.exportRuntimeRefresh}.'
      ],
      tips: ['Pecie downloadt nooit iets op de achtergrond.']
    },
    share: {
      title: 'Een project veilig delen',
      summary:
        'Maak een pakket van het project om aan iemand anders te geven, en importeer pakketten die je ontvangt.',
      steps: [
        'Kies {ui.shareTitle} in de kopbalk.',
        'Kies wat erin moet: alleen de huidige versie, of ook gegevens uit de tijdlijn, de volledige geschiedenis of gekozen mijlpalen.',
        'Kies {ui.sharePreviewAction} om te zien wat erin gaat en wat erbuiten blijft, en daarna {ui.shareCreateAction}.',
        'Om een pakket te openen, kies je {ui.shareImportAction}, het .pe-share-bestand en de importmodus.'
      ],
      tips: [
        'Een pakket met geschiedenis kan tekst die je vroeger hebt gewist weer terughaalbaar maken. De privacycontrole waarschuwt je voordat je het maakt.'
      ]
    },
    settingsGeneral: {
      title: 'Werkruimte, auteur en taal',
      summary:
        'In {ui.settings} staan je voorkeuren. Open ze vanaf het startscherm, of in een project via {ui.moreActions}.',
      steps: [
        'Wijzig de {ui.workspaceLabel} waarin nieuwe projecten worden gemaakt.',
        'Werk je auteursprofiel bij.',
        'Kies de {ui.uiLanguage}: Italiaans, Engels, Duits, Spaans, Frans, Nederlands, Pools of Portugees.',
        'Kies {ui.save} om de wijzigingen te bewaren, of {ui.cancel} om ze te verwerpen.'
      ],
      tips: []
    },
    appearance: {
      title: 'Thema, zoom en lettertype',
      summary: 'Bepaal hoe Pecie eruitziet: licht of donker, grootte en lettertype.',
      steps: [
        'Kies het {ui.theme}: licht, donker of hetzelfde als je systeem.',
        'Kies de {ui.uiZoom} om alles groter of kleiner te maken.',
        'Kies het {ui.fontPreference}; lettertypen die voor leesbaarheid zijn ontworpen, staan bij elkaar.'
      ],
      tips: [
        'Wijzigingen zie je meteen terwijl je kiest; {ui.cancel} zet het vorige uiterlijk terug.'
      ]
    },
    previewModes: {
      title: 'Voorbeeldmodi',
      summary: 'Kies hoeveel werk het voorbeeld doet, passend bij je computer.',
      steps: [
        'Open {ui.settings} en kies {ui.previewSettingsTitle}.',
        'Kies een {ui.previewModeLabel}: de lichtste voor oudere computers, de volledige voor de nauwkeurigste voorbeelden.'
      ],
      tips: [
        'De lichtste modus houdt de pagina-eindmarkeringen, maar zet sommige voorbeelden uit, ook het volledige exportvoorbeeld.'
      ]
    },
    privacyData: {
      title: 'Gegevens en privacy',
      summary: 'Zie wat Pecie op je computer bewaart en ruim op wat niet nodig is.',
      steps: [
        'Open {ui.settings} en kies {ui.privacyDashboardTitle}.',
        'Lees de lijst: bij elk item staat of het gevoelige gegevens kan bevatten en of het mag worden verwijderd.',
        'Start een opschoning, bijvoorbeeld van de logboeken of de cache. Pecie vraagt eerst om bevestiging.',
        'Voordat je Pecie verwijdert, wist {ui.prepareUninstall} de instellingen, het auteursprofiel en de logboeken.'
      ],
      tips: ['Opschoningen raken de tekst van je projecten nooit aan.']
    },
    plugins: {
      title: 'Plug-ins',
      summary:
        'Plug-ins voegen functies aan Pecie toe. Ze draaien afgeschermd en krijgen alleen de rechten die ze opgeven.',
      steps: [
        'Open {ui.settings} en kies {ui.pluginManagerTitle}.',
        'Kies {ui.pluginPackInstall} en open een .pe-plugin-bestand. Vóór de installatie laat Pecie zien wie de plug-in heeft gemaakt, wat hij kan wijzigen en wanneer hij draait.',
        'Lees de rechten van elke plug-in en zet hem dan aan of uit.'
      ],
      tips: [
        'Een plug-in met een probleem staat in de lijst met de reden en wordt niet geladen.',
        'Na een update blijft de vorige versie bewaard: met één knop zet je die terug.',
        'Als de bestanden van een geïnstalleerde plug-in veranderen, voert Pecie hem niet meer uit tot je hem opnieuw installeert.'
      ]
    },
    aiAssistants: {
      title: 'AI-assistenten',
      summary:
        'Een assistent zoals Claude of Codex kan via MCP aan een project werken, als je dat wilt. Alles staat uit totdat je een project aanzet.',
      steps: [
        'Open {ui.settings} en kies {ui.assistantsTitle}.',
        'Kies naast het project {ui.assistantsRead} of {ui.assistantsWrite}.',
        'Kies onder {ui.assistantsConnect} je assistent en kopieer de tekst. Voor Claude Code voer je die uit in een terminal; voor de andere voeg je die toe aan hun configuratiebestand en start je ze opnieuw.',
        'Vraag de assistent iets over het project, bijvoorbeeld welke pagina’s nog nagekeken moeten worden.'
      ],
      tips: [
        'Alles gebeurt op deze computer: Pecie opent geen verbinding. De assistent start de server van Pecie, ook als Pecie gesloten is. Wat hij leest, wordt verzonden naar het bedrijf dat hem beheert.',
        'Met {ui.assistantsWrite} kan hij pagina’s toevoegen, hun tekst en details wijzigen, mijlpalen maken en exporteren met de profielen van het project. Hij kan niets verwijderen of verplaatsen en geen geëxporteerd bestand vervangen.',
        'De {ui.timelineTitle} bewaart een versie van vóór zijn eerste wijziging en een na elke wijziging in een tekst, zodat je kunt vergelijken en teruggaan.',
        'Wijzigt hij de pagina waaraan je schrijft, dan blijft jouw tekst; zijn versie staat in de {ui.timelineTitle}.',
        'Kies {ui.assistantsOff} en de assistent verliest meteen de toegang.'
      ]
    },
    templatePacks: {
      title: 'Sjabloonpakketten',
      summary:
        'Sjabloonpakketten brengen kant-en-klare exportprofielen mee, met de sjablonen en stijlen die ze gebruiken. Ze komen als .pe-template-bestanden.',
      steps: [
        'Open {ui.settings} en kies {ui.templatePacksTitle}.',
        'Kies {ui.templatePacksInstall} en selecteer het .pe-template-bestand. Pecie controleert elk bestand van het pakket voordat het wordt geïnstalleerd.',
        'Als het pakket projectstructuren meebrengt, vind je ze tussen de kaarten bij {ui.template} wanneer je een project maakt. Het nieuwe project heeft de profielen en tekststijlen van het pakket dan al.',
        'Kies met een geopend project {ui.templatePacksAddToProject}: de profielen van het pakket worden naar het project gekopieerd en verschijnen bij {ui.export}.',
        'Als het pakket tekststijlen meebrengt, zet je de cursor in een alinea of selecteer je enkele woorden en kies je een stijl bij {ui.markdownStyle} in de opmaakbalk. {ui.markdownStyleNone} haalt de stijl weg. De stijlen komen ook in je exports voor Word, LibreOffice, pdf, web en e-book.',
        'Na een update zet de knop met het vorige versienummer die versie terug; {ui.templatePacksRemove} haalt het pakket uit Pecie.',
        'Kies {ui.publisherKeysAdd} onder {ui.publisherKeysTitle} om te controleren van wie een pakket komt, selecteer het sleutelbestand van de uitgever en vergelijk de getoonde code met die van de uitgever.',
        'Als een organisatie deze computer beheert, staan haar regels hier: welke pakketten en plug-ins zijn toegestaan en welke uitgevers voor iedereen vertrouwd zijn.'
      ],
      tips: [
        'Een pakket kan de pagina, kopteksten en stijlen van PDF-, DOCX- en ODT-bestanden meebrengen, en ook een sjabloon voor platte tekst.',
        'Een pakket kan de pdf ook pagina voor pagina opmaken: omslag, inhoudsopgave, kopregels, hoofdstukopeningen en QR-codes, ingevuld met de gegevens van het project.',
        'Een pakket met ontbrekende, gewijzigde of onveilige bestanden wordt geweigerd, en wat al is geïnstalleerd blijft zoals het was.'
      ]
    },
    expertMode: {
      title: 'Expertmodus',
      summary:
        'De expertmodus ontgrendelt de geavanceerde hulpmiddelen. Hij staat eerst uit en kan op elk moment weer uit.',
      steps: [
        'Open {ui.settings} en kies {ui.expertModeTitle}.',
        'Kies {ui.expertModeToggle} en sla op.'
      ],
      tips: [
        'Elk hulpmiddel toont zijn risiconiveau, en gevoelige acties vragen altijd om bevestiging.'
      ]
    },
    helpAndSupport: {
      title: 'Hulp, problemen melden en steun',
      summary: 'Deze gids, de rondleidingen, probleemmeldingen en het project achter Pecie.',
      steps: [
        'Open het {ui.guideCenterTitle} wanneer je wilt: het bevat deze handleiding, de rondleidingen, de Markdown-gids en de sneltoetsen.',
        'Om een probleem te melden, open je {ui.settings} en kies je {ui.sendBugReport}: je e-mailprogramma opent, zo mogelijk met het logboek als bijlage.',
        '{ui.info} toont de versie van Pecie.'
      ],
      tips: [
        'Pecie is gratis. Eén keer per maand vraagt een korte uitnodiging of je het wilt steunen; je kunt die altijd sluiten.'
      ]
    }
  },
  markdown: {
    intro: [
      "Pagina's in Pecie zijn gewone tekst in Markdown: een paar tekens zoals # of ** geven aan wat een kop is, wat vet is en wat een lijst is. Je kunt de tekens zelf typen of de opmaakbalk ze laten schrijven.",
      'Elk voorbeeld toont links wat je typt en rechts het resultaat. Selecteer een voorbeeld om het te kopiëren.'
    ],
    sections: [
      {
        title: 'Basisopmaak',
        intro: 'Deze tekens werken overal: in het voorbeeld en in elk exportformaat.',
        items: [
          {
            title: 'Koppen',
            description:
              'Een tot zes # gevolgd door een spatie. Koppen vormen de opbouw van de pagina en de inhoudsopgave van exports.',
            snippet: '# Titel van het hoofdstuk\n## Paragraaf\n### Subparagraaf'
          },
          {
            title: "Alinea's en regeleinden",
            description:
              "Laat een lege regel tussen alinea's. Een enkel regeleinde blijft binnen dezelfde alinea.",
            snippet: 'Eerste alinea, op één regel.\n\nTweede alinea,\ndie hier verdergaat.'
          },
          {
            title: 'Vet en cursief',
            description:
              'Twee sterretjes voor vet, een liggend streepje of een sterretje voor cursief. Je kunt ze combineren.',
            snippet: '**vette tekst**\n_cursieve tekst_\n**_vet en cursief_**'
          },
          {
            title: 'Lijsten',
            description:
              'Een streepje en een spatie beginnen een opsommingsteken; een getal en een punt een genummerde lijst. Spring vier spaties in om te nesten.',
            snippet: '- Eerste punt\n- Tweede punt\n    - Detail\n\n1. Eerste stap\n2. Tweede stap'
          },
          {
            title: 'Citaten',
            description: 'Begin de regel met > om een passage als citaat te laten opvallen.',
            snippet: '> Schrijven is herschrijven.'
          },
          {
            title: 'Links',
            description:
              'De getoonde woorden tussen vierkante haken, het adres tussen ronde haken.',
            snippet: '[Website van het project](https://example.com)\n<https://example.com>'
          },
          {
            title: 'Afbeeldingen',
            description:
              'Zoals een link, met ! ervoor. De woorden tussen haken beschrijven de afbeelding voor wie hem niet kan zien. De opmaakbalk kopieert de afbeelding voor je naar het project.',
            snippet: '![Omslag van de eerste druk](assets/images/cover.png)',
            rendered: false
          },
          {
            title: 'Scheidingslijn',
            description:
              'Drie streepjes op een eigen regel trekken een lijn tussen twee delen van de tekst.',
            snippet: 'Einde van het eerste deel.\n\n---\n\nBegin van het tweede deel.'
          }
        ]
      },
      {
        title: 'Uitgebreide opmaak',
        intro:
          'Veel gebruikt en ondersteund door de exports van Pecie. Sommige tekens hangen af van het eindformaat: controleer het exportvoorbeeld.',
        items: [
          {
            title: 'Voetnoten',
            description:
              'Een verwijzing in de tekst en de noot eronder, na een lege regel. Exports nummeren de noten voor je.',
            snippet: 'Zoals het archief laat zien[^1].\n\n[^1]: Gemeentearchief, map 12.'
          },
          {
            title: 'Tabellen',
            description:
              'Cellen gescheiden door | en een regel streepjes onder de kop. Dubbele punten bepalen de uitlijning. De opmaakbalk bouwt de tabel voor je.',
            snippet:
              '| Hoofdstuk | Woorden | Status |\n| :--- | ---: | :---: |\n| Een | 3200 | Definitief |\n| Twee | 1850 | Concept |'
          },
          {
            title: 'Checklists',
            description:
              'Een lijst met [ ] of [x] aan het begin van elk item. Handig voor revisies en taken.',
            snippet: '- [x] Concept klaar\n- [ ] Citaten controleren\n- [ ] Hardop voorlezen'
          },
          {
            title: 'Doorhalen, markeren en onderstrepen',
            description:
              'Twee tildes halen tekst door, twee isgelijktekens markeren hem. Onderstrepen heeft geen Markdown-teken: Pecie schrijft het als <u>.',
            snippet: '~~geschrapte tekst~~\n==gemarkeerde tekst==\n<u>onderstreepte tekst</u>',
            rendered: false
          },
          {
            title: 'Superscript en subscript',
            description: 'Tussen dakjes voor superscript, tussen enkele tildes voor subscript.',
            snippet: 'E = mc^2^\nH~2~O',
            rendered: false
          },
          {
            title: 'Code',
            description:
              'Backticks voor een kort stukje code in een zin; drie backticks op eigen regels voor een blok. Zet de taal achter de openende backticks.',
            snippet: 'Voer eerst `npm install` uit.\n\n```json\n{ "title": "Mijn boek" }\n```'
          },
          {
            title: 'Een teken tonen zoals het is',
            description:
              'Zet een backslash voor een teken om het te tonen in plaats van ermee op te maken.',
            snippet: '\\*niet cursief\\*\n\\# geen kop'
          }
        ]
      },
      {
        title: 'Alleen in Pecie',
        intro:
          'Tekens die Pecie aan Markdown toevoegt voor links, bronvermeldingen, lettertypen en tekeningen.',
        items: [
          {
            title: "Links tussen pagina's",
            description:
              'De titel van een andere pagina van het project tussen dubbele vierkante haken. Na een | kun je andere woorden schrijven om te tonen.',
            snippet: 'Zie [[Hoofdstuk 2]] en [[Notities over bronnen|mijn notities]].',
            rendered: false
          },
          {
            title: 'Bronvermeldingen',
            description:
              '@ gevolgd door de sleutel van een bron uit je literatuurlijst, tussen vierkante haken. Exports schrijven de bronvermelding in de gekozen stijl.',
            snippet: 'Dat is bekend [@smith2020, p. 12].',
            rendered: false
          },
          {
            title: 'Lettertype van een passage',
            description:
              'De opmaakbalk schrijft dit teken als je een lettertype kiest voor geselecteerde woorden. Pdf-exports behouden het lettertype.',
            snippet: '[een andere stem]{.font-lora}'
          },
          {
            title: 'Diagrammen',
            description:
              'Een codeblok gemarkeerd als mermaid wordt een diagram in het voorbeeld en in exports. De opmaakbalk voegt een kant-en-klaar voorbeeld in.',
            snippet: '```mermaid\nflowchart LR\n  Idee --> Concept --> Revisie\n```',
            rendered: false
          }
        ]
      }
    ],
    notes: [
      'Koppen, lijsten, links, citaten, voetnoten, tabellen en codeblokken zien er in elk exportformaat goed uit.',
      'Markeren, superscript, subscript en checklists hangen af van het formaat: controleer het voorbeeld vóór de definitieve export.'
    ]
  },
  shortcuts: {
    note: 'Gebruik op macOS Cmd waar deze lijst Ctrl zegt.',
    editingTitle: 'Schrijven en opmaken',
    structureTitle: 'Structuur en navigatie',
    labels: {
      save: 'Opslaan en een herstelpunt maken',
      heading: 'Kop',
      bold: 'Vet',
      italic: 'Cursief',
      underline: 'Onderstrepen',
      strikethrough: 'Doorhalen',
      bullets: 'Opsomming',
      numbered: 'Genummerde lijst',
      checklist: 'Checklist',
      quote: 'Citaat',
      link: 'Link',
      image: 'Afbeelding invoegen',
      citation: 'Bronvermelding',
      footnote: 'Voetnoot',
      inlineCode: 'Code in de tekst',
      codeBlock: 'Codeblok',
      highlight: 'Markeren',
      superscript: 'Superscript',
      subscript: 'Subscript',
      table: 'Tabel invoegen',
      structureMove: 'Vorig of volgend item in de structuur',
      structureFirstLast: 'Eerste of laatste item',
      structureOpenClose: 'Een map openen of sluiten',
      structureOpenPage: 'De geselecteerde pagina openen',
      structureReorder: 'Het geselecteerde item verplaatsen',
      structureDelete: 'Het geselecteerde item verwijderen',
      leaveFocus: 'Focusmodus verlaten, een venster sluiten'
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
