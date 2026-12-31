import type { ManualContent } from './structure'

/** El manual en español. */
export const manualEsES: ManualContent = {
  intro:
    'Todas las funciones de Pecie, capítulo a capítulo: para qué sirven, cómo se usan y qué conviene saber.',
  searchLabel: 'Buscar en el manual',
  searchEmpty: 'Ningún tema coincide con tu búsqueda.',
  chaptersLabel: 'Capítulos',
  stepsHeading: 'Cómo se hace',
  tipsHeading: 'Conviene saber',
  chapters: {
    start: {
      title: 'Primeros pasos',
      intro: 'Configura Pecie una vez, crea tu primer proyecto y vuelve a encontrar tus proyectos.'
    },
    writing: {
      title: 'Escribir',
      intro: 'El editor, sus herramientas y todo lo que ayuda a escribir una página.'
    },
    organizing: {
      title: 'Organizar el proyecto',
      intro:
        'Da una estructura al proyecto, describe cada página y mira la obra desde distintos ángulos.'
    },
    research: {
      title: 'Investigación y fuentes',
      intro: 'Ten notas, PDF, documentos de referencia y citas junto al texto.'
    },
    history: {
      title: 'Historial y versiones',
      intro:
        'Cada versión guardada sigue disponible: compara, recupera y marca los momentos importantes.'
    },
    output: {
      title: 'Exportar y compartir',
      intro:
        'Convierte el proyecto en archivos terminados o entrégalo a otra persona de forma segura.'
    },
    settings: {
      title: 'Configuración y ayuda',
      intro: 'Adapta Pecie a tu forma de trabajar y cuida tus datos locales.'
    }
  },
  topics: {
    firstRun: {
      title: 'El primer inicio',
      summary:
        'La primera vez que abres Pecie, una breve configuración te pregunta dónde guardar tus proyectos y quién eres. Puedes cambiar ambas cosas más tarde en {ui.settings}.',
      steps: [
        'Elige la {ui.workspaceLabel}: ahí se crean los proyectos nuevos.',
        'Completa tu perfil de autor. {ui.authorName} es obligatorio; el cargo, la institución y el departamento son opcionales.',
        'Elige el idioma de la interfaz y el tema, y confirma. Pecie abre la pantalla de inicio.'
      ],
      tips: [
        'Pecie arranca en el idioma de tu sistema cuando es uno de los ocho que habla.',
        'El perfil de autor se reutiliza en todos los proyectos, por ejemplo en las portadas.'
      ]
    },
    createProject: {
      title: 'Crear un proyecto',
      summary:
        'Un proyecto es una carpeta terminada en .pe que guarda tus páginas, notas, adjuntos e historial. Se crea desde la pantalla de inicio.',
      steps: [
        'Escribe el {ui.projectTitle}. Pecie propone a partir de él el nombre de la carpeta.',
        'Elige una {ui.template} entre las tarjetas; el panel de la derecha explica qué prepara cada una.',
        'Elige el {ui.projectLanguage}: los títulos de las páginas y los textos iniciales del proyecto se escriben en ese idioma.',
        'Revisa la {ui.destinationDirectory}, cámbiala con {ui.browse} si hace falta y elige {ui.startWriting}.'
      ],
      tips: [
        'El idioma del proyecto puede ser distinto del de la interfaz: puedes escribir en neerlandés con Pecie en español.',
        'Todo se queda en tu ordenador. No se envía nada a internet.'
      ]
    },
    templates: {
      title: 'Plantillas',
      summary:
        'Cada plantilla empieza el proyecto con una estructura pensada para un tipo de trabajo: proyecto en blanco, tesis, artículo científico, libro o ensayo, manual, revista, artículo, guion de vídeo o guion de cine.',
      steps: [
        'Lee la tarjeta de una plantilla: «Ideal para», «Estructura inicial» y «Qué prepara» la describen.',
        'Elige la más cercana. Cada página y carpeta que crea se puede renombrar, mover o eliminar.',
        'Rellena los campos entre corchetes, como [Departamento], en la portada o en la ficha del proyecto.'
      ],
      tips: [
        'Todas las plantillas incluyen un centro de escritura para notas y material de trabajo que no se exporta.',
        'Las páginas que añadas después también empiezan en el idioma del proyecto.'
      ]
    },
    openProjects: {
      title: 'Abrir proyectos y proyectos recientes',
      summary:
        'La pantalla de inicio muestra tus proyectos recientes y permite abrir cualquier otra carpeta de proyecto.',
      steps: [
        'Elige un proyecto reciente, o {ui.quickResume} para volver al último.',
        'Para abrir un proyecto que no está en la lista, elige {ui.openExisting} y selecciona su carpeta .pe.',
        'Quita un proyecto de la lista con el botón que tiene al lado. La carpeta no se toca.'
      ],
      tips: [
        'Un proyecto reciente cuya carpeta se ha movido o eliminado aparece como no disponible, con el motivo.',
        'Dentro de un proyecto, {ui.moreActions} ofrece {ui.openAnotherProject} y {ui.newProject}.'
      ]
    },
    manageProjects: {
      title: 'Archivar, restaurar y eliminar proyectos',
      summary: '{ui.manageProjects} mantiene corta la lista de proyectos activos sin perder nada.',
      steps: [
        'En la pantalla de inicio elige {ui.manageProjects}.',
        'Elige {ui.archiveProject} para sacar un proyecto de la lista activa; {ui.restoreProject} lo devuelve.',
        'Elige {ui.deleteProject} solo para borrar la carpeta del proyecto del disco. Pecie pide confirmación antes.'
      ],
      tips: [
        'Eliminar borra todas las páginas, adjuntos e historial del proyecto y no se puede deshacer. Si tienes dudas, archívalo.'
      ]
    },
    recoverProject: {
      title: 'Recuperar un proyecto dañado',
      summary:
        'Si faltan los archivos que describen un proyecto o no se pueden leer, Pecie explica qué ocurre y puede reconstruir tus textos en un proyecto nuevo.',
      steps: [
        'Abre el proyecto como siempre. Si no se abre, una ventana enumera los problemas encontrados.',
        'Elige {ui.recoveryAction}. Pecie crea un proyecto nuevo junto al dañado con los textos que encuentra en docs/ y research/.',
        'Abre el proyecto nuevo y lee el informe de recuperación: indica qué se ha recuperado y qué no.'
      ],
      tips: [
        'La carpeta dañada nunca se modifica, así que puedes seguir intentando otras formas de recuperarla.'
      ]
    },
    editor: {
      title: 'El espacio de trabajo',
      summary:
        'Dentro de un proyecto la ventana tiene tres zonas: la estructura a la izquierda, el editor en el centro y el panel de contexto a la derecha.',
      steps: [
        'Selecciona una página en la estructura para abrirla en el editor.',
        'Usa {ui.showStructure} y {ui.showContextPanel} para mostrar u ocultar los paneles laterales cuando necesites más espacio.',
        'Cambia de vista con las pestañas de arriba: {ui.workspaceViewEditor}, {ui.workspaceViewResearch}, {ui.workspaceViewTimeline}, {ui.workspaceViewOutliner}, {ui.workspaceViewCorkboard} y {ui.workspaceViewScrivenings}.'
      ],
      tips: ['{ui.backToProjects} vuelve a la pantalla de inicio; antes se guarda tu trabajo.']
    },
    formatting: {
      title: 'Dar formato al texto',
      summary:
        'Las páginas se escriben en Markdown, texto sencillo con marcas ligeras para títulos, énfasis y listas. La barra de formato escribe las marcas por ti.',
      steps: [
        'Selecciona unas palabras o coloca el cursor donde quieras escribir.',
        'Elige un botón de la barra de formato: título, negrita, cursiva, listas, cita, enlace, nota al pie, tabla y más.',
        'O usa el teclado: cada botón muestra su atajo, como Ctrl+B para la negrita (Cmd+B en macOS).'
      ],
      tips: [
        'La sección {ui.guideCenterSectionMarkdown} de esta guía muestra cada marca con un ejemplo que puedes copiar.'
      ]
    },
    editorViews: {
      title: 'Escribir, vista previa o ambas',
      summary:
        'El editor muestra el texto tal como lo escribes, tal como se verá o las dos cosas a la vez.',
      steps: [
        'Elige {ui.editorViewWrite} para escribir el texto Markdown.',
        'Elige {ui.editorViewPreview} para leer la página con formato, con imágenes, tablas y diagramas.',
        'Elige {ui.editorViewSplit} para escribir en un lado y ver el resultado en el otro.'
      ],
      tips: ['En la vista previa, un enlace a otra página abre esa página.']
    },
    saving: {
      title: 'Guardar',
      summary:
        'Pecie guarda tu página solo mientras escribes. Guardar a mano registra además una versión en la línea de tiempo.',
      steps: [
        'Escribe: tras una breve pausa la página se guarda automáticamente.',
        'Elige {ui.saveNow} o pulsa Ctrl+S (Cmd+S en macOS) cuando llegues a un punto que quieras conservar: Pecie guarda y registra un punto de control.',
        'Mira la barra de estado: indica cuándo hay cambios sin guardar y cuándo se guardó la página.'
      ],
      tips: [
        'Si un guardado falla, tu texto se queda en el editor y Pecie explica por qué. No se pierde nada.'
      ]
    },
    focusModes: {
      title: 'Modo foco y modo máquina de escribir',
      summary: 'Dos formas de mantener la atención en el texto.',
      steps: [
        'Elige {ui.focusMode} en la barra de estado: los paneles laterales desaparecen y el texto queda centrado. Pulsa Esc para salir.',
        'Elige {ui.typewriterMode}: la línea que escribes se mantiene cerca del centro de la pantalla.'
      ],
      tips: ['Puedes usar los dos modos a la vez.']
    },
    wordGoal: {
      title: 'Recuento de palabras y metas',
      summary:
        'La barra de estado cuenta las palabras de la página. Puedes dar una meta a cada página y seguir tu avance.',
      steps: [
        'Elige {ui.setWordGoal} en la barra de estado.',
        'Escribe el número de palabras que buscas y guarda la meta.',
        'La barra de estado muestra cuánto llevas; puedes cambiar o quitar la meta cuando quieras.'
      ],
      tips: ['El panel de contexto también muestra las palabras escritas en la sesión actual.']
    },
    fonts: {
      title: 'Fuentes',
      summary:
        'Una fuente se usa en toda la interfaz y como fuente predeterminada de tus documentos. Partes de una página pueden usar otra, como en un procesador de textos.',
      steps: [
        'Abre {ui.settings} y elige {ui.fontPickerChange} en {ui.fontPreference}. Busca o explora las fuentes por tipo y confirma.',
        'Para cambiar la fuente de un fragmento, selecciónalo y elige una fuente en {ui.markdownFont}, en la barra de formato.',
        'Elige {ui.markdownFontDefault} para devolver al fragmento la fuente predeterminada.'
      ],
      tips: [
        'Todas las fuentes vienen incluidas en Pecie y las exportaciones PDF las incrustan, así que el PDF se ve igual en cualquier ordenador.',
        'Las exportaciones DOCX, ODT y HTML conservan el texto, pero no la fuente de cada fragmento.'
      ]
    },
    images: {
      title: 'Imágenes',
      summary: 'Las imágenes se copian dentro del proyecto, así viajan con él.',
      steps: [
        'Elige {ui.markdownImage} en la barra de formato y selecciona un archivo PNG, JPG, WebP o GIF.',
        'Escribe el {ui.imageDialogAltText}: describe la imagen a quien no puede verla.',
        'Elige {ui.imageDialogConfirm}. La imagen aparece en la vista previa y en las exportaciones.'
      ],
      tips: [
        'Si una página usa imágenes de carpetas externas al proyecto, Pecie ofrece {ui.externalImagesAction} para que el proyecto quede completo.',
        'La misma imagen insertada dos veces se guarda una sola vez.'
      ]
    },
    visualBlocks: {
      title: 'Diagramas, mapas mentales y gráficos',
      summary:
        'Pecie dibuja diagramas, mapas mentales y gráficos a partir de una breve descripción de texto que queda en la página.',
      steps: [
        'Elige {ui.visualBlocksMermaid}, {ui.visualBlocksMarkmap} o {ui.visualBlocksChart} en la barra de formato.',
        'Modifica el ejemplo que inserta Pecie: nombres, pasos, valores.',
        'Abre la vista previa para ver el dibujo. Las exportaciones lo incluyen como imagen.'
      ],
      tips: [
        'Los pies de los diagramas siguen el idioma del proyecto en las vistas previas y en las exportaciones.'
      ]
    },
    pageLinks: {
      title: 'Enlaces entre páginas',
      summary: 'Escribe el título de otra página entre dobles corchetes para enlazarla.',
      steps: [
        'Escribe [[Título de la página]] en el texto. Para mostrar otras palabras, escribe [[Título de la página|texto mostrado]].',
        'En la vista previa, elige el enlace para abrir esa página, con el ratón o el teclado.',
        'Abre el panel de contexto: {ui.backlinksTitle} enumera las páginas y notas que enlazan con la página que estás leyendo.'
      ],
      tips: [
        'Un enlace a una página que no existe aparece como pendiente: crea una página con ese título para completarlo.',
        'Antes de eliminar una página, Pecie te dice cuántos enlaces a ella dejarán de funcionar.'
      ]
    },
    pageOutline: {
      title: 'Esquema de la página',
      summary: 'Los títulos de la página forman un esquema para moverte por los textos largos.',
      steps: [
        'Escribe los títulos con #, ## y así sucesivamente.',
        'Abre {ui.documentOutline} en el panel de contexto.',
        'Elige un título para ir a él, en el editor o en la vista previa.'
      ],
      tips: []
    },
    pageMarkers: {
      title: 'Fines de página',
      summary:
        'En los formatos con páginas, como el PDF, Pecie puede mostrar dónde terminará probablemente cada página.',
      steps: [
        'Elige {ui.showPageMarkers} en la barra de estado.',
        'Lee las marcas en la vista previa: estiman dónde caen los saltos de página.'
      ],
      tips: [
        'Las marcas son una estimación: la maquetación final depende de la exportación. Los formatos sin páginas fijas, como EPUB, no las tienen.'
      ]
    },
    structure: {
      title: 'La estructura del proyecto',
      summary:
        'La estructura de la izquierda contiene páginas y carpetas en orden de lectura. Las carpetas agrupan páginas; las páginas contienen el texto.',
      steps: [
        'Elige {ui.newNode}, indica si es una página o una carpeta, ponle un título y elige dónde va.',
        'Una página nueva puede empezar vacía, desde un modelo (capítulo, notas, escena) o como copia de otra página ({ui.newNodeContentSourceDuplicate}).',
        'Arrastra páginas y carpetas para reordenarlas o para moverlas a otra carpeta.',
        'Usa {ui.binderMoveInto} y {ui.binderMoveOut} para cambiar de carpeta sin arrastrar, y {ui.deleteNode} para eliminar tras confirmar.'
      ],
      tips: [
        'Eliminar una carpeta elimina también las páginas que contiene. Pecie muestra cuántas son antes de confirmar.'
      ]
    },
    structureKeyboard: {
      title: 'La estructura con el teclado',
      summary: 'Todo en la estructura funciona sin ratón.',
      steps: [
        'Las flechas arriba y abajo pasan de un elemento a otro; Inicio y Fin van al primero y al último.',
        'La flecha derecha abre una carpeta; la flecha izquierda la cierra o sube a la carpeta superior.',
        'Intro abre en el editor la página seleccionada.',
        'Alt con las flechas mueve el elemento: arriba, abajo, dentro de la carpeta de arriba o fuera de su carpeta. Supr lo elimina tras confirmar.'
      ],
      tips: []
    },
    pageDetails: {
      title: 'Detalles de la página',
      summary:
        'Cada página puede tener un estado, etiquetas, un breve resumen y una decisión sobre la exportación.',
      steps: [
        'Abre {ui.pageDetailsTitle} en el panel de contexto.',
        'Elige el estado: Borrador, En curso, Por revisar o Final.',
        'Añade {ui.pageDetailsTags} separadas por comas y escribe un {ui.pageDetailsSummary}.',
        'Desmarca {ui.pageDetailsIncludeInExport} en las páginas que deben quedar fuera del documento terminado.'
      ],
      tips: ['El esquema, el tablero y la búsqueda usan estos detalles.']
    },
    writingHub: {
      title: 'Centro de escritura y notas',
      summary:
        'El centro de escritura reúne notas, borradores, fuentes y adjuntos. Apoyan tu trabajo y no se exportan.',
      steps: [
        'Abre la carpeta del centro de escritura en la estructura y añade notas como cualquier otra página.',
        'Para usar una nota en una página, arrástrala desde la estructura al editor: su texto se añade donde la sueltes.',
        'Guarda archivos y documentos en el proyecto con {ui.importAttachment}.'
      ],
      tips: []
    },
    outliner: {
      title: 'Esquema',
      summary:
        'Una tabla de todas las páginas con su estado, etiquetas, último cambio y decisión de exportación.',
      steps: [
        'Elige {ui.workspaceViewOutliner} entre las vistas.',
        'Lee el proyecto de un vistazo y detecta las páginas que necesitan trabajo.',
        'Elige un título para seleccionar la página; vuelve a elegirlo para abrirla en el editor.'
      ],
      tips: []
    },
    corkboard: {
      title: 'Tablero',
      summary: 'Cada página como una tarjeta con su resumen, como fichas clavadas en un tablero.',
      steps: [
        'Elige {ui.workspaceViewCorkboard} entre las vistas.',
        'Lee los resúmenes para comprobar el hilo de la obra.',
        'Elige una tarjeta para seleccionar la página; vuelve a elegirla para abrirla.'
      ],
      tips: [
        'Una tarjeta sin resumen te lleva a los detalles de la página, donde puedes escribir uno.'
      ]
    },
    scrivenings: {
      title: 'Texto continuo',
      summary: 'Lee y edita varias páginas una tras otra, como un solo texto.',
      steps: [
        'Elige {ui.workspaceViewScrivenings} entre las vistas.',
        'Elige las páginas: {ui.scriveningsSelectAll}, {ui.scriveningsUseBinderSelection} o márcalas una a una.',
        'Edita cualquier página directamente: cada una se guarda en su propio archivo, sola o con Ctrl+S.',
        'Elige {ui.scriveningsOpenInEditor} para seguir con una página con todas las herramientas del editor.'
      ],
      tips: []
    },
    search: {
      title: 'Búsqueda, filtros y búsquedas guardadas',
      summary:
        'La búsqueda encuentra palabras en títulos, páginas, notas, nombres de adjuntos y el texto de los documentos de referencia.',
      steps: [
        'Elige {ui.globalSearchTitle} en el panel de la estructura y escribe lo que buscas.',
        'Acota los resultados con los {ui.searchFiltersLegend}: etiqueta, estado, tipo, fecha de cambio o cambios después de un hito.',
        'Elige {ui.savedSearchSave} para conservar una búsqueda que usas a menudo; se guarda en el proyecto.'
      ],
      tips: ['Elige un resultado para abrir la página o el documento donde se encontró.']
    },
    researchView: {
      title: 'La vista Investigación',
      summary:
        'Un espacio para notas de investigación y PDF, vinculados al manuscrito pero fuera de las exportaciones.',
      steps: [
        'Elige {ui.workspaceViewResearch} entre las vistas.',
        'Crea una nota con {ui.researchCreateNoteAction} y elige su tipo: idea, metodológica, descartada o supervisión.',
        'Añade PDF con {ui.researchImportPdfAction} y léelos junto a tus notas.',
        'Vincula una nota con un PDF o una página e indica cómo: lo apoya, lo contradice o lo amplía.'
      ],
      tips: ['Los vínculos con páginas aparecen en el panel de contexto de esa página.']
    },
    referenceDocuments: {
      title: 'Documentos de referencia',
      summary:
        'Guarda en el proyecto PDF, libros electrónicos, hojas de cálculo, presentaciones y documentos de texto, y léelos junto a tu página.',
      steps: [
        'En el panel de contexto elige {ui.importAttachment} o suelta ahí los archivos.',
        'Elige un documento: se abre junto al editor. Los PDF tienen navegación por páginas y zoom, los libros electrónicos capítulos y las hojas de cálculo hojas.',
        'Elige {ui.referenceOpenExternal} para los formatos que Pecie no puede mostrar.'
      ],
      tips: [
        'Cada archivo puede ocupar hasta 500 MB. La búsqueda también encuentra palabras dentro de estos documentos.'
      ]
    },
    citations: {
      title: 'Citas y bibliografía',
      summary:
        'Cita tus fuentes con claves de un archivo de bibliografía; las exportaciones las convierten en citas y bibliografía con el estilo elegido.',
      steps: [
        'Guarda tus fuentes en el proyecto, en citations/references.bib (BibTeX) o en un archivo CSL JSON.',
        'Elige {ui.markdownCitation} en la barra de formato o escribe @: Pecie sugiere las claves que coinciden.',
        'En el panel de contexto, {ui.citationProfilesTitle} fija el estilo de citas del proyecto y enumera los problemas que hay que resolver antes de exportar.'
      ],
      tips: ['El título de la bibliografía sigue el idioma del proyecto.']
    },
    timeline: {
      title: 'Línea de tiempo e hitos',
      summary:
        'La línea de tiempo enumera las versiones del proyecto: puntos de control registrados al guardar a mano, hitos con el nombre que les das y restauraciones.',
      steps: [
        'Elige {ui.workspaceViewTimeline} entre las vistas.',
        'Elige {ui.timelineCreateMilestone}, dale un nombre claro y, si quieres, una nota: por ejemplo «Borrador enviado a la directora».',
        'Si un evento aparece como incoherente, elige {ui.timelineRepair}.'
      ],
      tips: ['Un hito necesita al menos un cambio desde el anterior.']
    },
    compareRestore: {
      title: 'Comparar y restaurar versiones',
      summary:
        'Compara una página con una versión anterior y recupera la página entera o solo un fragmento.',
      steps: [
        'Elige {ui.comparePreviousVersion}, desde la línea de tiempo o desde el panel de contexto.',
        'Lee las diferencias entre la versión anterior y la actual.',
        'Elige {ui.restoreThisVersion} para recuperar la página entera, o selecciona un fragmento y elige {ui.restoreSelectedText}.'
      ],
      tips: [
        'Restaurar nunca borra el historial: la versión actual se queda en la línea de tiempo.'
      ]
    },
    expertTools: {
      title: 'Herramientas expertas',
      summary:
        'Para usuarios avanzados: el historial técnico del proyecto, marcadores en las versiones, un restablecimiento guiado de todo el proyecto y los registros de la aplicación.',
      steps: [
        'Activa el {ui.expertModeTitle} en {ui.settings}.',
        'En el proyecto abre {ui.moreActions} y elige {ui.expertToolsTitle}.',
        'Usa las pestañas {ui.expertTabHistory}, {ui.expertTabTags}, {ui.expertTabReset} y {ui.expertTabLogs}.'
      ],
      tips: [
        'El restablecimiento guiado muestra cada archivo que cambia y te pide escribir el título del proyecto. El trabajo aún no registrado se guarda antes en un punto de control.'
      ]
    },
    export: {
      title: 'Exportar',
      summary:
        'Pecie exporta a PDF, DOCX, ODT, RTF, EPUB, LaTeX, JATS XML, TEI XML, Markdown y texto plano.',
      steps: [
        'Elige {ui.export} en la cabecera.',
        'Elige el {ui.format} y el {ui.scope}: {ui.currentDocument} o {ui.wholeProject}.',
        'Revisa el {ui.exportProfile} y la {ui.outputPath}, que Pecie propone a partir del título.',
        'Elige {ui.startExport}.'
      ],
      tips: [
        'Las páginas que sus detalles excluyen de la exportación se quedan fuera.',
        'Si falta algo, el mensaje dice qué y cómo solucionarlo.'
      ]
    },
    exportPreview: {
      title: 'Vista previa antes de exportar',
      summary: 'Mira el resultado antes de que se escriba el archivo.',
      steps: [
        'En la ventana de exportación, activa {ui.exportPreviewBeforeSave}.',
        'Inicia la exportación: primero se abre la vista previa, página a página.',
        'Elige {ui.exportPreviewConfirm} para escribir el archivo, o {ui.exportPreviewModify} para volver y cambiar algo.'
      ],
      tips: [
        'La elección se recuerda para cada perfil de exportación. El modo de vista previa más ligero desactiva la vista previa completa.'
      ]
    },
    exportComponents: {
      title: 'Componentes de exportación',
      summary:
        'Los motores que generan los archivos vienen incluidos en Pecie. Algunos perfiles opcionales necesitan componentes adicionales instalados en el ordenador.',
      steps: [
        'Abre {ui.settings} y elige {ui.exportRuntimeSettingsTitle}.',
        'Comprueba qué componentes están incluidos y cuáles faltan.',
        'Después de instalar un componente, elige {ui.exportRuntimeRefresh}.'
      ],
      tips: ['Pecie nunca descarga nada en segundo plano.']
    },
    share: {
      title: 'Compartir un proyecto de forma segura',
      summary:
        'Crea un paquete del proyecto para dárselo a otra persona e importa los paquetes que recibas.',
      steps: [
        'Elige {ui.shareTitle} en la cabecera.',
        'Elige qué incluir: solo la versión actual, o también la información de la línea de tiempo, el historial completo o hitos concretos.',
        'Elige {ui.sharePreviewAction} para ver qué entra y qué queda fuera, y después {ui.shareCreateAction}.',
        'Para abrir un paquete, elige {ui.shareImportAction}, el archivo .pe-share y el modo de importación.'
      ],
      tips: [
        'Un paquete con historial puede hacer recuperable un texto que borraste en el pasado. La revisión de privacidad te avisa antes de crearlo.'
      ]
    },
    settingsGeneral: {
      title: 'Espacio de trabajo, autor e idioma',
      summary:
        '{ui.settings} reúne tus preferencias. Ábrela desde la pantalla de inicio o, dentro de un proyecto, desde {ui.moreActions}.',
      steps: [
        'Cambia la {ui.workspaceLabel} donde se crean los proyectos nuevos.',
        'Actualiza tu perfil de autor.',
        'Elige el {ui.uiLanguage}: italiano, inglés, alemán, español, francés, neerlandés, polaco o portugués.',
        'Elige {ui.save} para conservar los cambios o {ui.cancel} para descartarlos.'
      ],
      tips: []
    },
    appearance: {
      title: 'Tema, zoom y fuente',
      summary: 'Ajusta el aspecto de Pecie: claro u oscuro, tamaño y fuente.',
      steps: [
        'Elige el {ui.theme}: claro, oscuro o el mismo que el del sistema.',
        'Elige el {ui.uiZoom} para ver todo más grande o más pequeño.',
        'Elige la {ui.fontPreference}; las fuentes pensadas para la legibilidad están agrupadas.'
      ],
      tips: [
        'Los cambios se ven al momento mientras eliges; {ui.cancel} recupera el aspecto anterior.'
      ]
    },
    previewModes: {
      title: 'Modos de vista previa',
      summary: 'Elige cuánto trabajo hace la vista previa, según tu ordenador.',
      steps: [
        'Abre {ui.settings} y elige {ui.previewSettingsTitle}.',
        'Elige un {ui.previewModeLabel}: el más ligero para ordenadores antiguos, el completo para las vistas previas más fieles.'
      ],
      tips: [
        'El modo más ligero mantiene las marcas de fin de página, pero desactiva algunas vistas previas, entre ellas la vista previa completa de la exportación.'
      ]
    },
    privacyData: {
      title: 'Datos y privacidad',
      summary: 'Mira qué guarda Pecie en tu ordenador y limpia lo que no hace falta.',
      steps: [
        'Abre {ui.settings} y elige {ui.privacyDashboardTitle}.',
        'Lee la lista: cada elemento indica si puede contener datos sensibles y si se puede eliminar.',
        'Ejecuta una limpieza, por ejemplo de los registros o de la caché. Pecie pide confirmación antes.',
        'Antes de desinstalar Pecie, {ui.prepareUninstall} elimina su configuración, el perfil de autor y los registros.'
      ],
      tips: ['Las limpiezas nunca tocan el texto de tus proyectos.']
    },
    plugins: {
      title: 'Plugins',
      summary:
        'Los plugins añaden funciones a Pecie. Se ejecutan aislados y solo reciben los permisos que declaran.',
      steps: [
        'Abre {ui.settings} y elige {ui.pluginManagerTitle}.',
        'Elige {ui.pluginPackInstall} y abre un archivo .pe-plugin. Antes de instalarlo, Pecie muestra quién lo ha hecho, qué puede cambiar y cuándo se ejecuta.',
        'Lee los permisos de cada plugin y actívalo o desactívalo.'
      ],
      tips: [
        'Un plugin con un problema aparece en la lista con el motivo y no se carga.',
        'Tras una actualización se conserva la versión anterior: un botón la restaura.',
        'Si cambian los archivos de un plugin instalado, Pecie deja de ejecutarlo hasta que lo instales de nuevo.'
      ]
    },
    aiAssistants: {
      title: 'Asistentes de IA',
      summary:
        'Un asistente como Claude o Codex puede trabajar en un proyecto mediante MCP, si quieres. Todo está desactivado hasta que actives un proyecto.',
      steps: [
        'Abre {ui.settings} y elige {ui.assistantsTitle}.',
        'Junto al proyecto, elige {ui.assistantsRead} o {ui.assistantsWrite}.',
        'En {ui.assistantsConnect}, elige tu asistente y copia el texto. Para Claude Code ejecútalo en un terminal; para los demás añádelo a su archivo de configuración y reinícialos.',
        'Pregunta al asistente algo sobre el proyecto, por ejemplo qué páginas faltan por revisar.'
      ],
      tips: [
        'Todo ocurre en este ordenador: Pecie no abre conexiones. Es el asistente quien inicia el servidor de Pecie, incluso con Pecie cerrado. Lo que lee se envía a la empresa que lo gestiona.',
        'Con {ui.assistantsWrite} puede añadir páginas, cambiar su texto y sus detalles, crear hitos y exportar con los perfiles del proyecto. No puede eliminar ni mover nada, ni reemplazar un archivo exportado.',
        'La {ui.timelineTitle} guarda una versión anterior a su primer cambio y otra después de cada cambio en un texto, para que puedas compararlas y volver atrás.',
        'Si cambia la página que estás escribiendo, tu texto se queda; su versión está en la {ui.timelineTitle}.',
        'Elige {ui.assistantsOff} y el asistente pierde el acceso de inmediato.'
      ]
    },
    templatePacks: {
      title: 'Paquetes de plantillas',
      summary:
        'Los paquetes de plantillas traen perfiles de exportación listos, con las plantillas y los estilos que usan. Llegan como archivos .pe-template.',
      steps: [
        'Abre {ui.settings} y elige {ui.templatePacksTitle}.',
        'Elige {ui.templatePacksInstall} y selecciona el archivo .pe-template. Pecie comprueba cada archivo del paquete antes de instalarlo.',
        'Si el paquete trae estructuras de proyecto, las encuentras entre las tarjetas de {ui.template} al crear un proyecto. El proyecto nuevo ya tiene los perfiles y los estilos de texto del paquete.',
        'Con un proyecto abierto, elige {ui.templatePacksAddToProject}: los perfiles del paquete se copian en el proyecto y aparecen en {ui.export}.',
        'Si el paquete trae estilos de texto, pon el cursor en un párrafo o selecciona unas palabras y elige un estilo en {ui.markdownStyle}, en la barra de formato. {ui.markdownStyleNone} lo quita. Los estilos también llegan a las exportaciones para Word, LibreOffice, PDF, web y libro electrónico.',
        'Después de una actualización, el botón con el número de la versión anterior la recupera; {ui.templatePacksRemove} saca el paquete de Pecie.',
        'Para comprobar de quién viene un paquete, elige {ui.publisherKeysAdd} en {ui.publisherKeysTitle}, selecciona el archivo de clave que te dio el editor y compara el código que aparece con el del editor.',
        'Si una organización gestiona este ordenador, aquí aparecen sus reglas: qué paquetes y plugins se permiten y qué editores son de confianza para todos.'
      ],
      tips: [
        'Un paquete puede traer la página, los encabezados y los estilos de los archivos PDF, DOCX y ODT, y también una plantilla para el texto plano.',
        'Un paquete también puede maquetar el PDF página por página: portada, índice, encabezados, inicios de capítulo y códigos QR, rellenados con los datos del proyecto.',
        'Un paquete con archivos que faltan, modificados o no seguros se rechaza, y lo que ya está instalado se queda como estaba.'
      ]
    },
    expertMode: {
      title: 'Modo experto',
      summary:
        'El modo experto desbloquea las herramientas avanzadas. Está desactivado al principio y puedes volver a desactivarlo cuando quieras.',
      steps: [
        'Abre {ui.settings} y elige {ui.expertModeTitle}.',
        'Elige {ui.expertModeToggle} y guarda.'
      ],
      tips: [
        'Cada herramienta muestra su nivel de riesgo, y las acciones delicadas siempre piden confirmación.'
      ]
    },
    helpAndSupport: {
      title: 'Ayuda, avisar de problemas y apoyo',
      summary:
        'Esta guía, los recorridos guiados, los avisos de problemas y el proyecto que hay detrás de Pecie.',
      steps: [
        'Abre el {ui.guideCenterTitle} cuando quieras: contiene este manual, los recorridos guiados, la guía de Markdown y los atajos.',
        'Para avisar de un problema, abre {ui.settings} y elige {ui.sendBugReport}: se abre tu programa de correo con el registro adjunto cuando es posible.',
        '{ui.info} muestra la versión de Pecie.'
      ],
      tips: [
        'Pecie es gratuito. Una vez al mes, una breve invitación te pregunta si quieres apoyarlo; siempre puedes cerrarla.'
      ]
    }
  },
  markdown: {
    intro: [
      'Las páginas de Pecie son texto sencillo escrito en Markdown: unas pocas marcas como # o ** indican qué es un título, qué va en negrita, qué es una lista. Puedes escribir las marcas tú o dejar que las escriba la barra de formato.',
      'Cada ejemplo muestra a la izquierda lo que escribes y a la derecha el resultado. Selecciona un ejemplo para copiarlo.'
    ],
    sections: [
      {
        title: 'Sintaxis básica',
        intro:
          'Estas marcas funcionan en todas partes: en la vista previa y en todos los formatos de exportación.',
        items: [
          {
            title: 'Títulos',
            description:
              'De uno a seis # seguidos de un espacio. Los títulos forman el esquema de la página y el índice de las exportaciones.',
            snippet: '# Título del capítulo\n## Sección\n### Subsección'
          },
          {
            title: 'Párrafos y saltos de línea',
            description:
              'Deja una línea vacía entre párrafos. Un salto de línea simple sigue en el mismo párrafo.',
            snippet: 'Primer párrafo, en una línea.\n\nSegundo párrafo,\nque sigue aquí.'
          },
          {
            title: 'Negrita y cursiva',
            description:
              'Dos asteriscos para la negrita, un guion bajo o un asterisco para la cursiva. Se pueden combinar.',
            snippet: '**texto en negrita**\n_texto en cursiva_\n**_negrita y cursiva_**'
          },
          {
            title: 'Listas',
            description:
              'Un guion y un espacio empiezan una viñeta; un número y un punto, una lista numerada. Sangra cuatro espacios para anidar.',
            snippet:
              '- Primer punto\n- Segundo punto\n    - Detalle\n\n1. Primer paso\n2. Segundo paso'
          },
          {
            title: 'Citas',
            description: 'Empieza la línea con > para destacar un fragmento como cita.',
            snippet: '> Escribir es reescribir.'
          },
          {
            title: 'Enlaces',
            description:
              'Las palabras que se muestran entre corchetes y la dirección entre paréntesis.',
            snippet: '[Web del proyecto](https://example.com)\n<https://example.com>'
          },
          {
            title: 'Imágenes',
            description:
              'Como un enlace con ! delante. Las palabras entre corchetes describen la imagen a quien no puede verla. La barra de formato copia la imagen en el proyecto por ti.',
            snippet: '![Cubierta de la primera edición](assets/images/cover.png)',
            rendered: false
          },
          {
            title: 'Separador',
            description:
              'Tres guiones en una línea propia trazan una línea entre dos partes del texto.',
            snippet: 'Fin de la primera parte.\n\n---\n\nInicio de la segunda parte.'
          }
        ]
      },
      {
        title: 'Sintaxis ampliada',
        intro:
          'Muy extendida y compatible con las exportaciones de Pecie. Algunas marcas dependen del formato final: revisa la vista previa de exportación.',
        items: [
          {
            title: 'Notas al pie',
            description:
              'Una llamada en el texto y la nota más abajo, tras una línea vacía. Las exportaciones numeran las notas por ti.',
            snippet: 'Como muestra el archivo[^1].\n\n[^1]: Archivo municipal, carpeta 12.'
          },
          {
            title: 'Tablas',
            description:
              'Celdas separadas por | y una línea de guiones bajo la cabecera. Los dos puntos fijan la alineación. La barra de formato construye la tabla por ti.',
            snippet:
              '| Capítulo | Palabras | Estado |\n| :--- | ---: | :---: |\n| Uno | 3200 | Final |\n| Dos | 1850 | Borrador |'
          },
          {
            title: 'Listas de comprobación',
            description:
              'Una lista con [ ] o [x] al principio de cada elemento. Útil para revisiones y tareas.',
            snippet: '- [x] Borrador terminado\n- [ ] Revisar las citas\n- [ ] Leerlo en voz alta'
          },
          {
            title: 'Tachado, resaltado y subrayado',
            description:
              'Dos virgulillas tachan el texto, dos signos de igual lo resaltan. El subrayado no tiene marca Markdown: Pecie lo escribe como <u>.',
            snippet: '~~texto eliminado~~\n==texto resaltado==\n<u>texto subrayado</u>',
            rendered: false
          },
          {
            title: 'Superíndice y subíndice',
            description:
              'Entre acentos circunflejos para el superíndice, entre virgulillas simples para el subíndice.',
            snippet: 'E = mc^2^\nH~2~O',
            rendered: false
          },
          {
            title: 'Código',
            description:
              'Comillas invertidas para un trozo corto de código dentro de una frase; tres comillas invertidas en líneas propias para un bloque. Añade el lenguaje tras las de apertura.',
            snippet: 'Ejecuta antes `npm install`.\n\n```json\n{ "title": "Mi libro" }\n```'
          },
          {
            title: 'Mostrar una marca tal cual',
            description:
              'Pon una barra invertida delante de una marca para mostrarla en lugar de usarla para dar formato.',
            snippet: '\\*sin cursiva\\*\n\\# no es un título'
          }
        ]
      },
      {
        title: 'Solo en Pecie',
        intro: 'Marcas que Pecie añade a Markdown para enlaces, citas, fuentes y dibujos.',
        items: [
          {
            title: 'Enlaces entre páginas',
            description:
              'El título de otra página del proyecto entre dobles corchetes. Tras una | puedes escribir otras palabras para mostrar.',
            snippet: 'Mira [[Capítulo 2]] y [[Notas sobre las fuentes|mis notas]].',
            rendered: false
          },
          {
            title: 'Citas bibliográficas',
            description:
              '@ seguida de la clave de una fuente de tu bibliografía, entre corchetes. Las exportaciones escriben la cita con el estilo elegido.',
            snippet: 'Es bien sabido [@smith2020, p. 12].',
            rendered: false
          },
          {
            title: 'Fuente de un fragmento',
            description:
              'La barra de formato escribe esta marca cuando eliges una fuente para las palabras seleccionadas. Las exportaciones a PDF conservan la fuente.',
            snippet: '[otra voz]{.font-lora}'
          },
          {
            title: 'Diagramas',
            description:
              'Un bloque de código marcado como mermaid se convierte en un diagrama en la vista previa y en las exportaciones. La barra de formato inserta un ejemplo listo.',
            snippet: '```mermaid\nflowchart LR\n  Idea --> Borrador --> Revisión\n```',
            rendered: false
          }
        ]
      }
    ],
    notes: [
      'Títulos, listas, enlaces, citas, notas al pie, tablas y bloques de código se ven bien en todos los formatos de exportación.',
      'El resaltado, el superíndice, el subíndice y las listas de comprobación dependen del formato: revisa la vista previa antes de la exportación final.'
    ]
  },
  shortcuts: {
    note: 'En macOS, usa Cmd donde esta lista dice Ctrl.',
    editingTitle: 'Escritura y formato',
    structureTitle: 'Estructura y navegación',
    labels: {
      save: 'Guardar y registrar un punto de control',
      heading: 'Título',
      bold: 'Negrita',
      italic: 'Cursiva',
      underline: 'Subrayado',
      strikethrough: 'Tachado',
      bullets: 'Lista con viñetas',
      numbered: 'Lista numerada',
      checklist: 'Lista de comprobación',
      quote: 'Cita',
      link: 'Enlace',
      image: 'Insertar imagen',
      citation: 'Cita bibliográfica',
      footnote: 'Nota al pie',
      inlineCode: 'Código en línea',
      codeBlock: 'Bloque de código',
      highlight: 'Resaltado',
      superscript: 'Superíndice',
      subscript: 'Subíndice',
      table: 'Insertar tabla',
      structureMove: 'Elemento anterior o siguiente de la estructura',
      structureFirstLast: 'Primer o último elemento',
      structureOpenClose: 'Abrir o cerrar una carpeta',
      structureOpenPage: 'Abrir la página seleccionada',
      structureReorder: 'Mover el elemento seleccionado',
      structureDelete: 'Eliminar el elemento seleccionado',
      leaveFocus: 'Salir del modo foco, cerrar una ventana'
    },
    keyNames: {
      Ctrl: 'Ctrl',
      Shift: 'Mayús',
      Alt: 'Alt',
      Home: 'Inicio',
      End: 'Fin',
      Enter: 'Intro',
      Delete: 'Supr',
      Escape: 'Esc'
    }
  }
}
