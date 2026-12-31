import type { ManualContent } from './structure'

/** Podręcznik po polsku. */
export const manualPlPL: ManualContent = {
  intro:
    'Wszystkie funkcje Pecie, rozdział po rozdziale: do czego służą, jak z nich korzystać i co warto wiedzieć.',
  searchLabel: 'Szukaj w podręczniku',
  searchEmpty: 'Żaden temat nie pasuje do wyszukiwania.',
  chaptersLabel: 'Rozdziały',
  stepsHeading: 'Jak to zrobić',
  tipsHeading: 'Warto wiedzieć',
  chapters: {
    start: {
      title: 'Pierwsze kroki',
      intro: 'Skonfiguruj Pecie raz, utwórz pierwszy projekt i odnajduj swoje projekty.'
    },
    writing: {
      title: 'Pisanie',
      intro: 'Edytor, jego narzędzia i wszystko, co pomaga napisać stronę.'
    },
    organizing: {
      title: 'Porządkowanie projektu',
      intro:
        'Nadaj projektowi strukturę, opisz każdą stronę i spójrz na całość z różnych perspektyw.'
    },
    research: {
      title: 'Badania i źródła',
      intro: 'Trzymaj notatki, pliki PDF, dokumenty źródłowe i przypisy obok tekstu.'
    },
    history: {
      title: 'Historia i wersje',
      intro:
        'Każda zapisana wersja pozostaje dostępna: można porównywać, odzyskiwać i oznaczać ważne momenty.'
    },
    output: {
      title: 'Eksport i udostępnianie',
      intro: 'Zamień projekt w gotowe pliki albo bezpiecznie przekaż go innej osobie.'
    },
    settings: {
      title: 'Ustawienia i pomoc',
      intro: 'Dopasuj Pecie do swojego sposobu pracy i dbaj o dane lokalne.'
    }
  },
  topics: {
    firstRun: {
      title: 'Pierwsze uruchomienie',
      summary:
        'Przy pierwszym uruchomieniu krótka konfiguracja pyta, gdzie przechowywać projekty i kim jesteś. Obie rzeczy można później zmienić w sekcji {ui.settings}.',
      steps: [
        'Wybierz {ui.workspaceLabel}: tam powstają nowe projekty.',
        'Uzupełnij profil autora. Pole {ui.authorName} jest wymagane; rola, instytucja i wydział są opcjonalne.',
        'Wybierz język interfejsu i motyw, a następnie potwierdź. Pecie otworzy ekran startowy.'
      ],
      tips: [
        'Pecie uruchamia się w języku systemu, jeśli jest to jeden z ośmiu obsługiwanych języków.',
        'Profil autora jest używany w każdym projekcie, na przykład na stronach tytułowych.'
      ]
    },
    createProject: {
      title: 'Tworzenie projektu',
      summary:
        'Projekt to folder z rozszerzeniem .pe, który zawiera strony, notatki, załączniki i historię. Tworzy się go na ekranie startowym.',
      steps: [
        'Wpisz {ui.projectTitle}. Pecie zaproponuje na tej podstawie nazwę folderu.',
        'Wybierz {ui.template} spośród kart; panel po prawej wyjaśnia, co przygotowuje każdy z nich.',
        'Wybierz {ui.projectLanguage}: tytuły stron i teksty początkowe projektu będą w tym języku.',
        'Sprawdź {ui.destinationDirectory}, w razie potrzeby zmień go przyciskiem {ui.browse}, a potem wybierz {ui.startWriting}.'
      ],
      tips: [
        'Język projektu może się różnić od języka interfejsu: można pisać po niderlandzku, korzystając z Pecie po polsku.',
        'Wszystko zostaje na komputerze. Nic nie jest wysyłane do internetu.'
      ]
    },
    templates: {
      title: 'Szablony',
      summary:
        'Każdy szablon zaczyna projekt od struktury dopasowanej do rodzaju pracy: pusty projekt, praca dyplomowa, artykuł naukowy, książka lub esej, podręcznik, czasopismo, artykuł, scenariusz wideo lub scenariusz filmowy.',
      steps: [
        'Przeczytaj kartę szablonu: opisują go pola „Najlepszy do”, „Struktura początkowa” i „Co przygotowuje”.',
        'Wybierz najbliższy. Każdą utworzoną stronę i każdy folder można zmienić, przenieść lub usunąć.',
        'Uzupełnij pola w nawiasach kwadratowych, np. [Wydział], na stronie tytułowej lub w karcie projektu.'
      ],
      tips: [
        'Każdy szablon zawiera centrum pisania na notatki i materiały robocze, które nie trafiają do eksportu.',
        'Strony dodane później również zaczynają się w języku projektu.'
      ]
    },
    openProjects: {
      title: 'Otwieranie projektów i ostatnie projekty',
      summary:
        'Ekran startowy pokazuje ostatnie projekty i pozwala otworzyć dowolny inny folder projektu.',
      steps: [
        'Wybierz ostatni projekt albo opcję {ui.quickResume}, aby wrócić do ostatniego.',
        'Aby otworzyć projekt spoza listy, wybierz {ui.openExisting} i wskaż jego folder .pe.',
        'Usuń projekt z listy przyciskiem obok. Folder pozostaje nietknięty.'
      ],
      tips: [
        'Ostatni projekt, którego folder przeniesiono lub usunięto, jest oznaczony jako niedostępny, z podaniem przyczyny.',
        'W projekcie menu {ui.moreActions} zawiera opcje {ui.openAnotherProject} i {ui.newProject}.'
      ]
    },
    manageProjects: {
      title: 'Archiwizowanie, przywracanie i usuwanie projektów',
      summary:
        'Okno {ui.manageProjects} pozwala utrzymać krótką listę aktywnych projektów bez utraty czegokolwiek.',
      steps: [
        'Na ekranie startowym wybierz {ui.manageProjects}.',
        'Wybierz {ui.archiveProject}, aby zdjąć projekt z listy aktywnych; {ui.restoreProject} przywraca go z powrotem.',
        'Wybierz {ui.deleteProject} tylko wtedy, gdy chcesz usunąć folder projektu z dysku. Pecie najpierw prosi o potwierdzenie.'
      ],
      tips: [
        'Usunięcie kasuje wszystkie strony, załączniki i historię projektu i nie można go cofnąć. W razie wątpliwości lepiej zarchiwizować projekt.'
      ]
    },
    recoverProject: {
      title: 'Odzyskiwanie uszkodzonego projektu',
      summary:
        'Jeśli brakuje plików opisujących projekt lub nie da się ich odczytać, Pecie wyjaśnia problem i może odtworzyć teksty w nowym projekcie.',
      steps: [
        'Otwórz projekt jak zwykle. Jeśli się nie otworzy, okno wyświetli listę znalezionych problemów.',
        'Wybierz {ui.recoveryAction}. Pecie utworzy obok uszkodzonego nowy projekt z tekstami znalezionymi w docs/ i research/.',
        'Otwórz nowy projekt i przeczytaj raport odzyskiwania: pokazuje, co udało się odzyskać, a czego nie.'
      ],
      tips: [
        'Uszkodzony folder nigdy nie jest zmieniany, więc można jeszcze spróbować innych sposobów odzyskania.'
      ]
    },
    editor: {
      title: 'Obszar roboczy',
      summary:
        'W projekcie okno ma trzy części: strukturę po lewej, edytor pośrodku i panel kontekstu po prawej.',
      steps: [
        'Zaznacz stronę w strukturze, aby otworzyć ją w edytorze.',
        'Użyj opcji {ui.showStructure} i {ui.showContextPanel}, aby pokazać lub ukryć panele boczne, gdy potrzeba więcej miejsca.',
        'Zmieniaj widok kartami u góry: {ui.workspaceViewEditor}, {ui.workspaceViewResearch}, {ui.workspaceViewTimeline}, {ui.workspaceViewOutliner}, {ui.workspaceViewCorkboard} i {ui.workspaceViewScrivenings}.'
      ],
      tips: [
        'Przycisk {ui.backToProjects} prowadzi na ekran startowy; praca jest najpierw zapisywana.'
      ]
    },
    formatting: {
      title: 'Formatowanie tekstu',
      summary:
        'Strony pisze się w Markdownie, czyli zwykłym tekście z lekkimi znacznikami nagłówków, wyróżnień i list. Pasek formatowania wstawia znaczniki za Ciebie.',
      steps: [
        'Zaznacz kilka słów albo ustaw kursor tam, gdzie chcesz pisać.',
        'Wybierz przycisk na pasku formatowania: nagłówek, pogrubienie, kursywa, listy, cytat, link, przypis, tabela i inne.',
        'Można też użyć klawiatury: każdy przycisk pokazuje swój skrót, np. Ctrl+B dla pogrubienia (Cmd+B w macOS).'
      ],
      tips: [
        'Sekcja {ui.guideCenterSectionMarkdown} tej pomocy pokazuje każdy znacznik z przykładem do skopiowania.'
      ]
    },
    editorViews: {
      title: 'Pisanie, podgląd lub oba naraz',
      summary:
        'Edytor pokazuje tekst tak, jak go piszesz, tak, jak będzie wyglądał, albo oba widoki obok siebie.',
      steps: [
        'Wybierz {ui.editorViewWrite}, aby pisać tekst w Markdownie.',
        'Wybierz {ui.editorViewPreview}, aby czytać sformatowaną stronę z obrazami, tabelami i diagramami.',
        'Wybierz {ui.editorViewSplit}, aby pisać po jednej stronie i widzieć wynik po drugiej.'
      ],
      tips: ['W podglądzie link do innej strony otwiera tę stronę.']
    },
    saving: {
      title: 'Zapisywanie',
      summary:
        'Pecie samo zapisuje stronę podczas pisania. Ręczne zapisanie dodatkowo zapisuje wersję na osi czasu.',
      steps: [
        'Pisz: po krótkiej przerwie strona zapisuje się automatycznie.',
        'Wybierz {ui.saveNow} lub naciśnij Ctrl+S (Cmd+S w macOS), gdy dojdziesz do miejsca wartego zachowania: Pecie zapisze stronę i utworzy punkt kontrolny.',
        'Obserwuj pasek stanu: informuje o niezapisanych zmianach i o tym, kiedy strona została zapisana.'
      ],
      tips: [
        'Jeśli zapis się nie uda, tekst zostaje w edytorze, a Pecie wyjaśnia przyczynę. Nic nie ginie.'
      ]
    },
    focusModes: {
      title: 'Tryb skupienia i tryb maszyny do pisania',
      summary: 'Dwa sposoby, by utrzymać uwagę na tekście.',
      steps: [
        'Wybierz {ui.focusMode} na pasku stanu: panele boczne znikają, a tekst jest wyśrodkowany. Naciśnij Esc, aby wyjść.',
        'Wybierz {ui.typewriterMode}: wiersz, w którym piszesz, pozostaje blisko środka ekranu.'
      ],
      tips: ['Oba tryby można włączyć jednocześnie.']
    },
    wordGoal: {
      title: 'Liczba słów i cele',
      summary:
        'Pasek stanu liczy słowa na stronie. Każdej stronie można nadać cel i śledzić postępy.',
      steps: [
        'Wybierz {ui.setWordGoal} na pasku stanu.',
        'Wpisz docelową liczbę słów i zapisz cel.',
        'Pasek stanu pokazuje postęp; cel można w każdej chwili zmienić lub usunąć.'
      ],
      tips: ['Panel kontekstu pokazuje też słowa napisane w bieżącej sesji.']
    },
    fonts: {
      title: 'Czcionki',
      summary:
        'Jedna czcionka obowiązuje w całym interfejsie i jako domyślna czcionka dokumentów. Fragmenty strony mogą mieć inną czcionkę, jak w edytorze tekstu.',
      steps: [
        'Otwórz {ui.settings} i w sekcji {ui.fontPreference} wybierz {ui.fontPickerChange}. Wyszukaj lub przeglądaj czcionki według rodzaju i potwierdź.',
        'Aby zmienić czcionkę fragmentu, zaznacz go i wybierz czcionkę z listy {ui.markdownFont} na pasku formatowania.',
        'Wybierz {ui.markdownFontDefault}, aby przywrócić fragmentowi czcionkę domyślną.'
      ],
      tips: [
        'Wszystkie czcionki są dołączone do Pecie, a eksport do PDF je osadza, więc PDF wygląda tak samo na każdym komputerze.',
        'Eksport do DOCX, ODT i HTML zachowuje tekst, ale nie czcionkę poszczególnych fragmentów.'
      ]
    },
    images: {
      title: 'Obrazy',
      summary: 'Obrazy są kopiowane do projektu, więc przenoszą się razem z nim.',
      steps: [
        'Wybierz {ui.markdownImage} na pasku formatowania i wskaż plik PNG, JPG, WebP lub GIF.',
        'Wpisz {ui.imageDialogAltText}: opisuje obraz osobom, które go nie widzą.',
        'Wybierz {ui.imageDialogConfirm}. Obraz pojawi się w podglądzie i w eksportach.'
      ],
      tips: [
        'Jeśli strona używa obrazów z folderów spoza projektu, Pecie proponuje opcję {ui.externalImagesAction}, aby projekt był kompletny.',
        'Ten sam obraz wstawiony dwa razy jest przechowywany tylko raz.'
      ]
    },
    visualBlocks: {
      title: 'Diagramy, mapy myśli i wykresy',
      summary:
        'Pecie rysuje diagramy, mapy myśli i wykresy na podstawie krótkiego opisu tekstowego zapisanego na stronie.',
      steps: [
        'Wybierz {ui.visualBlocksMermaid}, {ui.visualBlocksMarkmap} lub {ui.visualBlocksChart} na pasku formatowania.',
        'Zmień przykład wstawiony przez Pecie: nazwy, kroki, wartości.',
        'Otwórz podgląd, aby zobaczyć rysunek. Eksporty zawierają go jako obraz.'
      ],
      tips: [
        'Podpisy pod diagramami są w języku projektu, zarówno w podglądzie, jak i w eksportach.'
      ]
    },
    pageLinks: {
      title: 'Odnośniki między stronami',
      summary:
        'Wpisz tytuł innej strony w podwójnych nawiasach kwadratowych, aby utworzyć do niej odnośnik.',
      steps: [
        'Wpisz [[Tytuł strony]] w tekście. Aby pokazać inne słowa, napisz [[Tytuł strony|wyświetlany tekst]].',
        'W podglądzie wybierz odnośnik myszą lub klawiaturą, aby otworzyć tę stronę.',
        'Otwórz panel kontekstu: sekcja {ui.backlinksTitle} pokazuje strony i notatki, które prowadzą do czytanej strony.'
      ],
      tips: [
        'Odnośnik do nieistniejącej strony jest oznaczony jako brakujący: utwórz stronę o tym tytule, aby go uzupełnić.',
        'Przed usunięciem strony Pecie informuje, ile odnośników do niej przestanie działać.'
      ]
    },
    pageOutline: {
      title: 'Konspekt strony',
      summary: 'Nagłówki strony tworzą konspekt, który ułatwia poruszanie się po długich tekstach.',
      steps: [
        'Pisz nagłówki za pomocą #, ## i tak dalej.',
        'Otwórz sekcję {ui.documentOutline} w panelu kontekstu.',
        'Wybierz nagłówek, aby do niego przejść w edytorze lub w podglądzie.'
      ],
      tips: []
    },
    pageMarkers: {
      title: 'Końce stron',
      summary:
        'W formatach ze stronami, takich jak PDF, Pecie może pokazać, gdzie prawdopodobnie skończy się każda strona.',
      steps: [
        'Wybierz {ui.showPageMarkers} na pasku stanu.',
        'Odczytaj znaczniki w podglądzie: szacują, gdzie wypadną podziały stron.'
      ],
      tips: [
        'Znaczniki są szacunkowe: ostateczny układ zależy od eksportu. Formaty bez stałych stron, takie jak EPUB, ich nie mają.'
      ]
    },
    structure: {
      title: 'Struktura projektu',
      summary:
        'Struktura po lewej zawiera strony i foldery w kolejności czytania. Foldery grupują strony; strony zawierają tekst.',
      steps: [
        'Wybierz {ui.newNode}, wskaż stronę lub folder, nadaj tytuł i wybierz miejsce.',
        'Nowa strona może zacząć się pusta, od wzoru (rozdział, notatki, scena) albo jako kopia innej strony (opcja {ui.newNodeContentSourceDuplicate}).',
        'Przeciągaj strony i foldery, aby zmienić ich kolejność lub przenieść je do innego folderu.',
        'Użyj opcji {ui.binderMoveInto} i {ui.binderMoveOut}, aby zmienić folder bez przeciągania, oraz {ui.deleteNode}, aby usunąć element po potwierdzeniu.'
      ],
      tips: [
        'Usunięcie folderu usuwa też strony w nim zawarte. Przed potwierdzeniem Pecie pokazuje, ile ich jest.'
      ]
    },
    structureKeyboard: {
      title: 'Struktura z klawiatury',
      summary: 'Wszystko w strukturze działa bez myszy.',
      steps: [
        'Strzałki w górę i w dół przechodzą między elementami; Home i End przechodzą do pierwszego i ostatniego.',
        'Strzałka w prawo otwiera folder, strzałka w lewo go zamyka lub przechodzi do folderu nadrzędnego.',
        'Enter otwiera zaznaczoną stronę w edytorze.',
        'Alt ze strzałkami przenosi element: w górę, w dół, do folderu powyżej lub poza jego folder. Delete usuwa go po potwierdzeniu.'
      ],
      tips: []
    },
    pageDetails: {
      title: 'Szczegóły strony',
      summary:
        'Każda strona może mieć status, tagi, krótkie streszczenie i ustawienie dotyczące eksportu.',
      steps: [
        'Otwórz sekcję {ui.pageDetailsTitle} w panelu kontekstu.',
        'Wybierz status: Szkic, W toku, Do przejrzenia lub Gotowe.',
        'Dodaj {ui.pageDetailsTags} oddzielone przecinkami i napisz {ui.pageDetailsSummary}.',
        'Odznacz opcję {ui.pageDetailsIncludeInExport} dla stron, które mają nie trafić do gotowego dokumentu.'
      ],
      tips: ['Konspekt, tablica korkowa i wyszukiwanie korzystają z tych informacji.']
    },
    writingHub: {
      title: 'Centrum pisania i notatki',
      summary:
        'Centrum pisania gromadzi notatki, szkice, źródła i załączniki. Wspierają pracę i nie trafiają do eksportu.',
      steps: [
        'Otwórz folder centrum pisania w strukturze i dodawaj notatki jak każdą inną stronę.',
        'Aby użyć notatki na stronie, przeciągnij ją ze struktury do edytora: jej tekst zostanie wstawiony w miejscu upuszczenia.',
        'Przechowuj pliki i dokumenty w projekcie za pomocą opcji {ui.importAttachment}.'
      ],
      tips: []
    },
    outliner: {
      title: 'Konspekt',
      summary:
        'Tabela wszystkich stron ze statusem, tagami, ostatnią zmianą i ustawieniem eksportu.',
      steps: [
        'Wybierz widok {ui.workspaceViewOutliner}.',
        'Obejmij projekt jednym spojrzeniem i znajdź strony wymagające pracy.',
        'Wybierz tytuł, aby zaznaczyć stronę; wybierz go ponownie, aby otworzyć ją w edytorze.'
      ],
      tips: []
    },
    corkboard: {
      title: 'Tablica korkowa',
      summary: 'Każda strona jako karta ze streszczeniem, jak fiszki przypięte do tablicy.',
      steps: [
        'Wybierz widok {ui.workspaceViewCorkboard}.',
        'Czytaj streszczenia, aby sprawdzić tok całej pracy.',
        'Wybierz kartę, aby zaznaczyć stronę; wybierz ją ponownie, aby ją otworzyć.'
      ],
      tips: ['Karta bez streszczenia odsyła do szczegółów strony, gdzie można je napisać.']
    },
    scrivenings: {
      title: 'Tekst ciągły',
      summary: 'Czytaj i edytuj kilka stron jedna po drugiej, jak jeden tekst.',
      steps: [
        'Wybierz widok {ui.workspaceViewScrivenings}.',
        'Wybierz strony: {ui.scriveningsSelectAll}, {ui.scriveningsUseBinderSelection} lub zaznacz je pojedynczo.',
        'Edytuj dowolną stronę bezpośrednio: każda zapisuje się we własnym pliku, sama lub po naciśnięciu Ctrl+S.',
        'Wybierz {ui.scriveningsOpenInEditor}, aby kontynuować pracę nad jedną stroną ze wszystkimi narzędziami edytora.'
      ],
      tips: []
    },
    search: {
      title: 'Wyszukiwanie, filtry i zapisane wyszukiwania',
      summary:
        'Wyszukiwanie znajduje słowa w tytułach, stronach, notatkach, nazwach załączników i tekście dokumentów źródłowych.',
      steps: [
        'Wybierz {ui.globalSearchTitle} w panelu struktury i wpisz, czego szukasz.',
        'Zawęź wyniki w sekcji {ui.searchFiltersLegend}: tag, status, typ, data zmiany lub zmiany po kamieniu milowym.',
        'Wybierz {ui.savedSearchSave}, aby zachować często używane wyszukiwanie; zostanie zapisane w projekcie.'
      ],
      tips: ['Wybierz wynik, aby otworzyć stronę lub dokument, w którym go znaleziono.']
    },
    researchView: {
      title: 'Widok Badania',
      summary:
        'Miejsce na notatki badawcze i pliki PDF, powiązane z rękopisem, ale wyłączone z eksportu.',
      steps: [
        'Wybierz widok {ui.workspaceViewResearch}.',
        'Utwórz notatkę przyciskiem {ui.researchCreateNoteAction} i wybierz jej rodzaj: pomysł, metodologiczna, odrzucona lub promotor.',
        'Dodaj pliki PDF przyciskiem {ui.researchImportPdfAction} i czytaj je obok notatek.',
        'Powiąż notatkę z plikiem PDF lub stroną i określ relację: wspiera, przeczy lub rozwija.'
      ],
      tips: ['Powiązania ze stronami pojawiają się w panelu kontekstu danej strony.']
    },
    referenceDocuments: {
      title: 'Dokumenty źródłowe',
      summary:
        'Przechowuj w projekcie pliki PDF, e-booki, arkusze kalkulacyjne, prezentacje i dokumenty tekstowe i czytaj je obok strony.',
      steps: [
        'W panelu kontekstu wybierz {ui.importAttachment} lub upuść tam pliki.',
        'Wybierz dokument: otworzy się obok edytora. PDF ma nawigację po stronach i powiększenie, e-booki rozdziały, a arkusze kalkulacyjne arkusze.',
        'Wybierz {ui.referenceOpenExternal} dla formatów, których Pecie nie potrafi wyświetlić.'
      ],
      tips: ['Każdy plik może mieć do 500 MB. Wyszukiwanie znajduje też słowa w tych dokumentach.']
    },
    citations: {
      title: 'Przypisy i bibliografia',
      summary:
        'Powołuj się na źródła za pomocą kluczy z pliku bibliografii; eksport zamienia je na przypisy i bibliografię w wybranym stylu.',
      steps: [
        'Przechowuj źródła w projekcie, w pliku citations/references.bib (BibTeX) lub w pliku CSL JSON.',
        'Wybierz {ui.markdownCitation} na pasku formatowania lub wpisz @: Pecie podpowie pasujące klucze.',
        'W panelu kontekstu sekcja {ui.citationProfilesTitle} ustala styl cytowania projektu i pokazuje problemy do rozwiązania przed eksportem.'
      ],
      tips: ['Tytuł bibliografii jest w języku projektu.']
    },
    timeline: {
      title: 'Oś czasu i kamienie milowe',
      summary:
        'Oś czasu pokazuje wersje projektu: punkty kontrolne z ręcznego zapisu, nazwane kamienie milowe i przywrócenia.',
      steps: [
        'Wybierz widok {ui.workspaceViewTimeline}.',
        'Wybierz {ui.timelineCreateMilestone}, nadaj mu jasną nazwę i opcjonalnie notatkę, np. „Szkic wysłany promotorce”.',
        'Jeśli zdarzenie jest oznaczone jako niespójne, wybierz {ui.timelineRepair}.'
      ],
      tips: ['Kamień milowy wymaga co najmniej jednej zmiany od poprzedniego.']
    },
    compareRestore: {
      title: 'Porównywanie i przywracanie wersji',
      summary: 'Porównaj stronę z wcześniejszą wersją i odzyskaj całą stronę albo tylko fragment.',
      steps: [
        'Wybierz {ui.comparePreviousVersion} na osi czasu lub w panelu kontekstu.',
        'Przeczytaj różnice między wcześniejszą a bieżącą wersją.',
        'Wybierz {ui.restoreThisVersion}, aby odzyskać całą stronę, albo zaznacz fragment i wybierz {ui.restoreSelectedText}.'
      ],
      tips: ['Przywracanie nigdy nie kasuje historii: bieżąca wersja zostaje na osi czasu.']
    },
    expertTools: {
      title: 'Narzędzia eksperta',
      summary:
        'Dla zaawansowanych: techniczna historia projektu, znaczniki wersji, przywracanie całego projektu z przewodnikiem i dzienniki aplikacji.',
      steps: [
        'Włącz {ui.expertModeTitle} w sekcji {ui.settings}.',
        'W projekcie otwórz menu {ui.moreActions} i wybierz {ui.expertToolsTitle}.',
        'Korzystaj z kart {ui.expertTabHistory}, {ui.expertTabTags}, {ui.expertTabReset} i {ui.expertTabLogs}.'
      ],
      tips: [
        'Przywracanie z przewodnikiem pokazuje każdy zmieniany plik i prosi o wpisanie tytułu projektu. Niezapisana praca jest najpierw zachowywana w punkcie kontrolnym.'
      ]
    },
    export: {
      title: 'Eksport',
      summary:
        'Pecie eksportuje do formatów PDF, DOCX, ODT, RTF, EPUB, LaTeX, JATS XML, TEI XML, Markdown i zwykłego tekstu.',
      steps: [
        'Wybierz {ui.export} w nagłówku.',
        'Wybierz pola {ui.format} i {ui.scope}: {ui.currentDocument} lub {ui.wholeProject}.',
        'Sprawdź {ui.exportProfile} oraz {ui.outputPath}, którą Pecie proponuje na podstawie tytułu.',
        'Wybierz {ui.startExport}.'
      ],
      tips: [
        'Strony wyłączone z eksportu w szczegółach strony zostają pominięte.',
        'Jeśli czegoś brakuje, komunikat mówi, czego i jak to naprawić.'
      ]
    },
    exportPreview: {
      title: 'Podgląd przed eksportem',
      summary: 'Zobacz wynik, zanim plik zostanie zapisany.',
      steps: [
        'W oknie eksportu włącz opcję {ui.exportPreviewBeforeSave}.',
        'Rozpocznij eksport: najpierw otworzy się podgląd, strona po stronie.',
        'Wybierz {ui.exportPreviewConfirm}, aby zapisać plik, albo {ui.exportPreviewModify}, aby wrócić i coś poprawić.'
      ],
      tips: [
        'Wybór jest zapamiętywany dla każdego profilu eksportu. Najlżejszy tryb podglądu wyłącza pełny podgląd.'
      ]
    },
    exportComponents: {
      title: 'Komponenty eksportu',
      summary:
        'Silniki tworzące pliki są dołączone do Pecie. Niektóre opcjonalne profile wymagają dodatkowych komponentów zainstalowanych na komputerze.',
      steps: [
        'Otwórz {ui.settings} i wybierz {ui.exportRuntimeSettingsTitle}.',
        'Sprawdź, które komponenty są dołączone, a których brakuje.',
        'Po zainstalowaniu komponentu wybierz {ui.exportRuntimeRefresh}.'
      ],
      tips: ['Pecie nigdy nie pobiera niczego w tle.']
    },
    share: {
      title: 'Bezpieczne udostępnianie projektu',
      summary: 'Utwórz pakiet projektu dla innej osoby i importuj otrzymane pakiety.',
      steps: [
        'Wybierz {ui.shareTitle} w nagłówku.',
        'Wybierz zawartość: tylko bieżącą wersję albo dodatkowo informacje z osi czasu, pełną historię lub wybrane kamienie milowe.',
        'Wybierz {ui.sharePreviewAction}, aby zobaczyć, co trafi do pakietu, a co nie, a potem {ui.shareCreateAction}.',
        'Aby otworzyć pakiet, wybierz {ui.shareImportAction}, plik .pe-share i tryb importu.'
      ],
      tips: [
        'Pakiet z historią może umożliwić odzyskanie tekstu usuniętego w przeszłości. Kontrola prywatności ostrzega przed utworzeniem takiego pakietu.'
      ]
    },
    settingsGeneral: {
      title: 'Obszar roboczy, autor i język',
      summary:
        'Sekcja {ui.settings} zawiera preferencje. Można ją otworzyć z ekranu startowego albo w projekcie z menu {ui.moreActions}.',
      steps: [
        'Zmień {ui.workspaceLabel}, w którym powstają nowe projekty.',
        'Zaktualizuj profil autora.',
        'Wybierz {ui.uiLanguage}: włoski, angielski, niemiecki, hiszpański, francuski, niderlandzki, polski lub portugalski.',
        'Wybierz {ui.save}, aby zachować zmiany, lub {ui.cancel}, aby je odrzucić.'
      ],
      tips: []
    },
    appearance: {
      title: 'Motyw, powiększenie i czcionka',
      summary: 'Dostosuj wygląd Pecie: jasny lub ciemny, rozmiar i czcionkę.',
      steps: [
        'Wybierz {ui.theme}: jasny, ciemny lub zgodny z systemem.',
        'Ustaw {ui.uiZoom}, aby wszystko powiększyć lub pomniejszyć.',
        'Wybierz {ui.fontPreference}; czcionki zaprojektowane z myślą o czytelności są zebrane w jednej grupie.'
      ],
      tips: ['Zmiany widać od razu podczas wybierania; {ui.cancel} przywraca poprzedni wygląd.']
    },
    previewModes: {
      title: 'Tryby podglądu',
      summary: 'Wybierz, ile pracy wykonuje podgląd, odpowiednio do możliwości komputera.',
      steps: [
        'Otwórz {ui.settings} i wybierz {ui.previewSettingsTitle}.',
        'Wybierz {ui.previewModeLabel}: najlżejszy dla starszych komputerów, pełny dla najdokładniejszych podglądów.'
      ],
      tips: [
        'Najlżejszy tryb zachowuje znaczniki końca strony, ale wyłącza niektóre podglądy, w tym pełny podgląd eksportu.'
      ]
    },
    privacyData: {
      title: 'Dane i prywatność',
      summary: 'Zobacz, co Pecie przechowuje na komputerze, i usuń to, co niepotrzebne.',
      steps: [
        'Otwórz {ui.settings} i wybierz {ui.privacyDashboardTitle}.',
        'Przeczytaj listę: przy każdej pozycji widać, czy może zawierać dane wrażliwe i czy można ją usunąć.',
        'Uruchom czyszczenie, np. dzienników lub pamięci podręcznej. Pecie najpierw prosi o potwierdzenie.',
        'Przed odinstalowaniem Pecie opcja {ui.prepareUninstall} usuwa ustawienia, profil autora i dzienniki.'
      ],
      tips: ['Czyszczenie nigdy nie dotyka tekstu projektów.']
    },
    plugins: {
      title: 'Wtyczki',
      summary:
        'Wtyczki dodają do Pecie nowe funkcje. Działają w izolacji i dostają tylko uprawnienia, które deklarują.',
      steps: [
        'Otwórz {ui.settings} i wybierz {ui.pluginManagerTitle}.',
        'Wybierz {ui.pluginPackInstall} i otwórz plik .pe-plugin. Przed instalacją Pecie pokazuje, kto przygotował wtyczkę, co może zmieniać i kiedy działa.',
        'Przeczytaj uprawnienia każdej wtyczki, a potem ją włącz lub wyłącz.'
      ],
      tips: [
        'Wtyczka z problemem jest widoczna na liście z podaniem przyczyny i nie jest wczytywana.',
        'Po aktualizacji poprzednia wersja jest zachowana: jeden przycisk ją przywraca.',
        'Jeśli pliki zainstalowanej wtyczki się zmienią, Pecie nie uruchamia jej, dopóki nie zainstalujesz jej ponownie.'
      ]
    },
    aiAssistants: {
      title: 'Asystenci AI',
      summary:
        'Asystent taki jak Claude czy Codex może pracować nad projektem przez MCP, jeśli tego chcesz. Wszystko jest wyłączone, dopóki nie włączysz projektu.',
      steps: [
        'Otwórz {ui.settings} i wybierz {ui.assistantsTitle}.',
        'Obok projektu wybierz {ui.assistantsRead} albo {ui.assistantsWrite}.',
        'W części {ui.assistantsConnect} wybierz swojego asystenta i skopiuj tekst. Dla Claude Code uruchom go w terminalu; dla innych dodaj go do ich pliku konfiguracji i uruchom je ponownie.',
        'Zapytaj asystenta o coś w projekcie, na przykład które strony wymagają jeszcze sprawdzenia.'
      ],
      tips: [
        'Wszystko dzieje się na tym komputerze: Pecie nie otwiera żadnego połączenia. To asystent uruchamia serwer Pecie, nawet gdy Pecie jest zamknięte. To, co czyta, jest wysyłane do firmy, która go prowadzi.',
        'Z opcją {ui.assistantsWrite} może dodawać strony, zmieniać ich tekst i szczegóły, tworzyć kamienie milowe i eksportować z profilami projektu. Nie może niczego usunąć ani przenieść, ani zastąpić wyeksportowanego pliku.',
        '{ui.timelineTitle} przechowuje wersję sprzed jego pierwszej zmiany i wersję po każdej zmianie tekstu, więc możesz je porównać i wrócić.',
        'Jeśli zmieni stronę, którą właśnie piszesz, Twój tekst zostaje; jego wersję pokazuje {ui.timelineTitle}.',
        'Wybierz {ui.assistantsOff}, a asystent od razu straci dostęp.'
      ]
    },
    templatePacks: {
      title: 'Pakiety szablonów',
      summary:
        'Pakiety szablonów zawierają gotowe profile eksportu razem z szablonami i stylami, których używają. Mają postać plików .pe-template.',
      steps: [
        'Otwórz {ui.settings} i wybierz {ui.templatePacksTitle}.',
        'Wybierz {ui.templatePacksInstall} i wskaż plik .pe-template. Pecie sprawdza każdy plik pakietu przed instalacją.',
        'Jeśli pakiet zawiera struktury projektów, znajdziesz je wśród kart {ui.template} podczas tworzenia projektu. Nowy projekt ma już profile i style tekstu z pakietu.',
        'Przy otwartym projekcie wybierz {ui.templatePacksAddToProject}: profile pakietu zostaną skopiowane do projektu i pojawią się w oknie {ui.export}.',
        'Jeśli pakiet zawiera style tekstu, ustaw kursor w akapicie albo zaznacz słowa i wybierz styl z listy {ui.markdownStyle} na pasku formatowania. {ui.markdownStyleNone} go usuwa. Style trafiają też do eksportu dla programów Word i LibreOffice, do plików PDF, stron internetowych i e-booków.',
        'Po aktualizacji przycisk z numerem poprzedniej wersji przywraca ją; {ui.templatePacksRemove} usuwa pakiet z Pecie.',
        'Aby sprawdzić, od kogo pochodzi pakiet, wybierz {ui.publisherKeysAdd} w sekcji {ui.publisherKeysTitle}, wskaż plik klucza otrzymany od wydawcy i porównaj wyświetlony kod z kodem wydawcy.',
        'Jeśli tym komputerem zarządza organizacja, jej zasady są widoczne tutaj: które pakiety i wtyczki są dozwolone i którzy wydawcy są zaufani dla wszystkich.'
      ],
      tips: [
        'Pakiet może zawierać układ strony, nagłówki i style plików PDF, DOCX i ODT, a także szablon zwykłego tekstu.',
        'Pakiet może też złożyć plik PDF strona po stronie: okładkę, spis treści, żywą paginę, początki rozdziałów i kody QR, wypełnione danymi projektu.',
        'Pakiet z brakującymi, zmienionymi lub niebezpiecznymi plikami zostaje odrzucony, a to, co już zainstalowano, pozostaje bez zmian.'
      ]
    },
    expertMode: {
      title: 'Tryb eksperta',
      summary:
        'Tryb eksperta odblokowuje narzędzia zaawansowane. Na początku jest wyłączony i w każdej chwili można go znów wyłączyć.',
      steps: [
        'Otwórz {ui.settings} i wybierz {ui.expertModeTitle}.',
        'Wybierz {ui.expertModeToggle} i zapisz.'
      ],
      tips: [
        'Każde narzędzie pokazuje poziom ryzyka, a ryzykowne działania zawsze wymagają potwierdzenia.'
      ]
    },
    helpAndSupport: {
      title: 'Pomoc, zgłaszanie problemów i wsparcie',
      summary:
        'Ta pomoc, przewodniki krok po kroku, zgłoszenia problemów i projekt stojący za Pecie.',
      steps: [
        'Otwórz {ui.guideCenterTitle} w dowolnej chwili: zawiera ten podręcznik, przewodniki krok po kroku, przewodnik po Markdownie i skróty.',
        'Aby zgłosić problem, otwórz {ui.settings} i wybierz {ui.sendBugReport}: otworzy się program pocztowy, w miarę możliwości z dołączonym dziennikiem.',
        'Przycisk {ui.info} pokazuje wersję Pecie.'
      ],
      tips: [
        'Pecie jest bezpłatne. Raz w miesiącu krótkie zaproszenie pyta, czy chcesz je wesprzeć; zawsze można je zamknąć.'
      ]
    }
  },
  markdown: {
    intro: [
      'Strony w Pecie to zwykły tekst w Markdownie: kilka znaczników, takich jak # czy **, określa, co jest nagłówkiem, co jest pogrubione, a co jest listą. Znaczniki można wpisywać samodzielnie albo zostawić to paskowi formatowania.',
      'Każdy przykład pokazuje po lewej to, co wpisujesz, a po prawej wynik. Zaznacz przykład, aby go skopiować.'
    ],
    sections: [
      {
        title: 'Podstawy',
        intro: 'Te znaczniki działają wszędzie: w podglądzie i w każdym formacie eksportu.',
        items: [
          {
            title: 'Nagłówki',
            description:
              'Od jednego do sześciu znaków #, a po nich spacja. Nagłówki tworzą konspekt strony i spis treści eksportów.',
            snippet: '# Tytuł rozdziału\n## Sekcja\n### Podsekcja'
          },
          {
            title: 'Akapity i podziały wierszy',
            description:
              'Między akapitami zostaw pusty wiersz. Pojedynczy podział wiersza pozostaje w tym samym akapicie.',
            snippet: 'Pierwszy akapit, w jednym wierszu.\n\nDrugi akapit,\nktóry trwa tutaj.'
          },
          {
            title: 'Pogrubienie i kursywa',
            description:
              'Dwie gwiazdki dla pogrubienia, podkreślnik lub gwiazdka dla kursywy. Można je łączyć.',
            snippet: '**pogrubiony tekst**\n_tekst kursywą_\n**_pogrubienie i kursywa_**'
          },
          {
            title: 'Listy',
            description:
              'Myślnik i spacja zaczynają punkt listy; liczba i kropka listę numerowaną. Wcięcie o cztery spacje tworzy listę zagnieżdżoną.',
            snippet:
              '- Pierwszy punkt\n- Drugi punkt\n    - Szczegół\n\n1. Pierwszy krok\n2. Drugi krok'
          },
          {
            title: 'Cytaty',
            description: 'Zacznij wiersz od >, aby wyróżnić fragment jako cytat.',
            snippet: '> Pisanie to przepisywanie.'
          },
          {
            title: 'Linki',
            description: 'Wyświetlane słowa w nawiasach kwadratowych, adres w nawiasach okrągłych.',
            snippet: '[Strona projektu](https://example.com)\n<https://example.com>'
          },
          {
            title: 'Obrazy',
            description:
              'Jak link poprzedzony znakiem !. Słowa w nawiasach opisują obraz osobom, które go nie widzą. Pasek formatowania sam kopiuje obraz do projektu.',
            snippet: '![Okładka pierwszego wydania](assets/images/cover.png)',
            rendered: false
          },
          {
            title: 'Linia oddzielająca',
            description:
              'Trzy myślniki w osobnym wierszu rysują linię między dwiema częściami tekstu.',
            snippet: 'Koniec pierwszej części.\n\n---\n\nPoczątek drugiej części.'
          }
        ]
      },
      {
        title: 'Składnia rozszerzona',
        intro:
          'Szeroko stosowana i obsługiwana przez eksport w Pecie. Niektóre znaczniki zależą od formatu docelowego: sprawdź podgląd eksportu.',
        items: [
          {
            title: 'Przypisy',
            description:
              'Odsyłacz w tekście i przypis niżej, po pustym wierszu. Eksport sam numeruje przypisy.',
            snippet: 'Jak pokazuje archiwum[^1].\n\n[^1]: Archiwum miejskie, teczka 12.'
          },
          {
            title: 'Tabele',
            description:
              'Komórki oddzielone znakiem | i wiersz myślników pod nagłówkiem. Dwukropki ustalają wyrównanie. Pasek formatowania sam buduje tabelę.',
            snippet:
              '| Rozdział | Słowa | Status |\n| :--- | ---: | :---: |\n| Jeden | 3200 | Gotowe |\n| Dwa | 1850 | Szkic |'
          },
          {
            title: 'Listy kontrolne',
            description:
              'Lista z [ ] lub [x] na początku każdej pozycji. Przydatna przy poprawkach i zadaniach.',
            snippet: '- [x] Szkic gotowy\n- [ ] Sprawdzić cytaty\n- [ ] Przeczytać na głos'
          },
          {
            title: 'Przekreślenie, wyróżnienie i podkreślenie',
            description:
              'Dwie tyldy przekreślają tekst, dwa znaki równości go wyróżniają. Podkreślenie nie ma znacznika Markdown: Pecie zapisuje je jako <u>.',
            snippet: '~~usunięty tekst~~\n==wyróżniony tekst==\n<u>podkreślony tekst</u>',
            rendered: false
          },
          {
            title: 'Indeks górny i dolny',
            description:
              'Między daszkami dla indeksu górnego, między pojedynczymi tyldami dla dolnego.',
            snippet: 'E = mc^2^\nH~2~O',
            rendered: false
          },
          {
            title: 'Kod',
            description:
              'Grawisy dla krótkiego fragmentu kodu w zdaniu; trzy grawisy w osobnych wierszach dla bloku. Język wpisz po grawisach otwierających.',
            snippet: 'Najpierw uruchom `npm install`.\n\n```json\n{ "title": "Moja książka" }\n```'
          },
          {
            title: 'Pokazanie znacznika dosłownie',
            description:
              'Postaw ukośnik wsteczny przed znacznikiem, aby go pokazać, zamiast formatować nim tekst.',
            snippet: '\\*bez kursywy\\*\n\\# to nie nagłówek'
          }
        ]
      },
      {
        title: 'Tylko w Pecie',
        intro:
          'Znaczniki, które Pecie dodaje do Markdownu dla odnośników, przypisów, czcionek i rysunków.',
        items: [
          {
            title: 'Odnośniki między stronami',
            description:
              'Tytuł innej strony projektu w podwójnych nawiasach kwadratowych. Po znaku | można wpisać inne wyświetlane słowa.',
            snippet: 'Zobacz [[Rozdział 2]] i [[Notatki o źródłach|moje notatki]].',
            rendered: false
          },
          {
            title: 'Przypisy bibliograficzne',
            description:
              '@ i klucz źródła z bibliografii, w nawiasach kwadratowych. Eksport zapisuje przypis w wybranym stylu.',
            snippet: 'To dobrze znane [@smith2020, s. 12].',
            rendered: false
          },
          {
            title: 'Czcionka fragmentu',
            description:
              'Pasek formatowania wstawia ten znacznik, gdy wybierasz czcionkę dla zaznaczonych słów. Eksport do PDF zachowuje czcionkę.',
            snippet: '[inny głos]{.font-lora}'
          },
          {
            title: 'Diagramy',
            description:
              'Blok kodu oznaczony jako mermaid staje się diagramem w podglądzie i w eksporcie. Pasek formatowania wstawia gotowy przykład.',
            snippet: '```mermaid\nflowchart LR\n  Pomysł --> Szkic --> Poprawki\n```',
            rendered: false
          }
        ]
      }
    ],
    notes: [
      'Nagłówki, listy, linki, cytaty, przypisy, tabele i bloki kodu wyglądają poprawnie w każdym formacie eksportu.',
      'Wyróżnienie, indeks górny, indeks dolny i listy kontrolne zależą od formatu: przed ostatecznym eksportem sprawdź podgląd.'
    ]
  },
  shortcuts: {
    note: 'W macOS używaj klawisza Cmd tam, gdzie ta lista podaje Ctrl.',
    editingTitle: 'Pisanie i formatowanie',
    structureTitle: 'Struktura i nawigacja',
    labels: {
      save: 'Zapisz i utwórz punkt kontrolny',
      heading: 'Nagłówek',
      bold: 'Pogrubienie',
      italic: 'Kursywa',
      underline: 'Podkreślenie',
      strikethrough: 'Przekreślenie',
      bullets: 'Lista punktowana',
      numbered: 'Lista numerowana',
      checklist: 'Lista kontrolna',
      quote: 'Cytat',
      link: 'Link',
      image: 'Wstaw obraz',
      citation: 'Przypis bibliograficzny',
      footnote: 'Przypis',
      inlineCode: 'Kod w tekście',
      codeBlock: 'Blok kodu',
      highlight: 'Wyróżnienie',
      superscript: 'Indeks górny',
      subscript: 'Indeks dolny',
      table: 'Wstaw tabelę',
      structureMove: 'Poprzedni lub następny element struktury',
      structureFirstLast: 'Pierwszy lub ostatni element',
      structureOpenClose: 'Otwórz lub zamknij folder',
      structureOpenPage: 'Otwórz zaznaczoną stronę',
      structureReorder: 'Przenieś zaznaczony element',
      structureDelete: 'Usuń zaznaczony element',
      leaveFocus: 'Wyjdź z trybu skupienia, zamknij okno'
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
