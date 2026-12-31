import type { ManualContent } from './structure'

/** Le manuel en français. */
export const manualFrFR: ManualContent = {
  intro:
    'Toutes les fonctions de Pecie, chapitre par chapitre : à quoi elles servent, comment les utiliser et ce qu’il est utile de savoir.',
  searchLabel: 'Rechercher dans le manuel',
  searchEmpty: 'Aucun sujet ne correspond à votre recherche.',
  chaptersLabel: 'Chapitres',
  stepsHeading: 'Comment faire',
  tipsHeading: 'Bon à savoir',
  chapters: {
    start: {
      title: 'Premiers pas',
      intro: 'Configurez Pecie une fois, créez votre premier projet et retrouvez vos projets.'
    },
    writing: {
      title: 'Écrire',
      intro: 'L’éditeur, ses outils et tout ce qui aide à écrire une page.'
    },
    organizing: {
      title: 'Organiser le projet',
      intro:
        'Donnez une structure au projet, décrivez chaque page et regardez l’ensemble sous différents angles.'
    },
    research: {
      title: 'Recherche et sources',
      intro: 'Gardez notes, PDF, documents de référence et citations à côté du texte.'
    },
    history: {
      title: 'Historique et versions',
      intro:
        'Chaque version enregistrée reste disponible : comparez, récupérez et marquez les moments importants.'
    },
    output: {
      title: 'Export et partage',
      intro: 'Transformez le projet en fichiers finis, ou confiez-le à quelqu’un en toute sécurité.'
    },
    settings: {
      title: 'Paramètres et aide',
      intro: 'Adaptez Pecie à votre façon de travailler et prenez soin de vos données locales.'
    }
  },
  topics: {
    firstRun: {
      title: 'Le premier lancement',
      summary:
        'À la première ouverture, une courte configuration vous demande où ranger vos projets et qui vous êtes. Vous pourrez modifier les deux plus tard dans {ui.settings}.',
      steps: [
        'Choisissez le {ui.workspaceLabel} : les nouveaux projets y sont créés.',
        'Remplissez votre profil d’auteur. Le {ui.authorName} est obligatoire ; la fonction, l’établissement et le service sont facultatifs.',
        'Choisissez la langue de l’interface et le thème, puis confirmez. Pecie ouvre l’écran d’accueil.'
      ],
      tips: [
        'Pecie démarre dans la langue de votre système quand c’est l’une des huit qu’il parle.',
        'Le profil d’auteur est réutilisé dans chaque projet, par exemple sur les pages de titre.'
      ]
    },
    createProject: {
      title: 'Créer un projet',
      summary:
        'Un projet est un dossier qui se termine par .pe et contient vos pages, notes, pièces jointes et historique. On le crée depuis l’écran d’accueil.',
      steps: [
        'Saisissez le {ui.projectTitle}. Pecie en déduit le nom du dossier.',
        'Choisissez un {ui.template} parmi les cartes ; le panneau de droite explique ce que chacun prépare.',
        'Choisissez la {ui.projectLanguage} : les titres des pages et les textes de départ du projet sont écrits dans cette langue.',
        'Vérifiez le {ui.destinationDirectory}, changez-le avec {ui.browse} si besoin, puis choisissez {ui.startWriting}.'
      ],
      tips: [
        'La langue du projet peut différer de celle de l’interface : vous pouvez écrire en néerlandais avec Pecie en français.',
        'Tout reste sur votre ordinateur. Rien n’est envoyé en ligne.'
      ]
    },
    templates: {
      title: 'Les modèles',
      summary:
        'Chaque modèle démarre le projet avec une structure adaptée à un type de travail : projet vierge, thèse, article scientifique, livre ou essai, manuel, revue, article, script vidéo ou scénario.',
      steps: [
        'Lisez la carte d’un modèle : « Idéal pour », « Structure initiale » et « Ce qu’il prépare » le décrivent.',
        'Choisissez le plus proche. Chaque page et chaque dossier qu’il crée peut être renommé, déplacé ou supprimé.',
        'Complétez les champs entre crochets, comme [Département], sur la page de titre ou dans la fiche du projet.'
      ],
      tips: [
        'Chaque modèle comprend un espace d’écriture pour les notes et le matériel de travail, qui ne sont pas exportés.',
        'Les pages ajoutées plus tard démarrent elles aussi dans la langue du projet.'
      ]
    },
    openProjects: {
      title: 'Ouvrir des projets et projets récents',
      summary:
        'L’écran d’accueil liste vos projets récents et permet d’ouvrir n’importe quel autre dossier de projet.',
      steps: [
        'Choisissez un projet récent, ou {ui.quickResume} pour revenir au dernier.',
        'Pour ouvrir un projet absent de la liste, choisissez {ui.openExisting} puis son dossier .pe.',
        'Retirez un projet de la liste avec le bouton à côté. Le dossier n’est pas touché.'
      ],
      tips: [
        'Un projet récent dont le dossier a été déplacé ou supprimé est signalé comme indisponible, avec la raison.',
        'Dans un projet, {ui.moreActions} propose {ui.openAnotherProject} et {ui.newProject}.'
      ]
    },
    manageProjects: {
      title: 'Archiver, restaurer et supprimer des projets',
      summary: '{ui.manageProjects} garde la liste des projets actifs courte sans rien perdre.',
      steps: [
        'Sur l’écran d’accueil, choisissez {ui.manageProjects}.',
        'Choisissez {ui.archiveProject} pour retirer un projet de la liste active ; {ui.restoreProject} le fait revenir.',
        'Choisissez {ui.deleteProject} seulement pour effacer le dossier du projet du disque. Pecie demande d’abord confirmation.'
      ],
      tips: [
        'La suppression efface toutes les pages, pièces jointes et l’historique du projet, sans retour possible. Dans le doute, archivez-le.'
      ]
    },
    recoverProject: {
      title: 'Récupérer un projet endommagé',
      summary:
        'Si les fichiers qui décrivent un projet manquent ou sont illisibles, Pecie explique le problème et peut reconstruire vos textes dans un nouveau projet.',
      steps: [
        'Ouvrez le projet comme d’habitude. S’il ne s’ouvre pas, une fenêtre liste les problèmes trouvés.',
        'Choisissez {ui.recoveryAction}. Pecie crée un nouveau projet à côté de l’ancien, avec les textes trouvés dans docs/ et research/.',
        'Ouvrez le nouveau projet et lisez le rapport de récupération : il indique ce qui a été récupéré et ce qui ne l’a pas été.'
      ],
      tips: [
        'Le dossier endommagé n’est jamais modifié : vous pouvez encore tenter d’autres moyens de le récupérer.'
      ]
    },
    editor: {
      title: 'L’espace de travail',
      summary:
        'Dans un projet, la fenêtre a trois zones : la structure à gauche, l’éditeur au centre et le panneau de contexte à droite.',
      steps: [
        'Sélectionnez une page dans la structure pour l’ouvrir dans l’éditeur.',
        'Utilisez {ui.showStructure} et {ui.showContextPanel} pour afficher ou masquer les panneaux latéraux quand vous avez besoin de place.',
        'Changez de vue avec les onglets du haut : {ui.workspaceViewEditor}, {ui.workspaceViewResearch}, {ui.workspaceViewTimeline}, {ui.workspaceViewOutliner}, {ui.workspaceViewCorkboard} et {ui.workspaceViewScrivenings}.'
      ],
      tips: [
        '{ui.backToProjects} ramène à l’écran d’accueil ; votre travail est d’abord enregistré.'
      ]
    },
    formatting: {
      title: 'Mettre en forme le texte',
      summary:
        'Les pages s’écrivent en Markdown, du texte simple avec de légères marques pour les titres, l’emphase et les listes. La barre de mise en forme écrit les marques pour vous.',
      steps: [
        'Sélectionnez quelques mots, ou placez le curseur là où vous voulez écrire.',
        'Choisissez un bouton de la barre de mise en forme : titre, gras, italique, listes, citation, lien, note de bas de page, tableau et plus encore.',
        'Ou utilisez le clavier : chaque bouton affiche son raccourci, comme Ctrl+B pour le gras (Cmd+B sur macOS).'
      ],
      tips: [
        'La section {ui.guideCenterSectionMarkdown} de ce guide montre chaque marque avec un exemple à copier.'
      ]
    },
    editorViews: {
      title: 'Écrire, voir le rendu ou les deux',
      summary:
        'L’éditeur montre le texte tel que vous l’écrivez, tel qu’il apparaîtra, ou les deux côte à côte.',
      steps: [
        'Choisissez {ui.editorViewWrite} pour écrire le texte Markdown.',
        'Choisissez {ui.editorViewPreview} pour lire la page mise en forme, avec images, tableaux et diagrammes.',
        'Choisissez {ui.editorViewSplit} pour écrire d’un côté et voir le résultat de l’autre.'
      ],
      tips: ['Dans le rendu, un lien vers une autre page ouvre cette page.']
    },
    saving: {
      title: 'Enregistrer',
      summary:
        'Pecie enregistre votre page tout seul pendant que vous écrivez. L’enregistrement manuel ajoute en plus une version à la chronologie.',
      steps: [
        'Écrivez : après une courte pause, la page est enregistrée automatiquement.',
        'Choisissez {ui.saveNow} ou appuyez sur Ctrl+S (Cmd+S sur macOS) quand vous atteignez un point à conserver : Pecie enregistre et crée un point de sauvegarde.',
        'Regardez la barre d’état : elle indique les modifications non enregistrées et l’heure du dernier enregistrement.'
      ],
      tips: [
        'Si un enregistrement échoue, votre texte reste dans l’éditeur et Pecie explique pourquoi. Rien n’est perdu.'
      ]
    },
    focusModes: {
      title: 'Mode focus et mode machine à écrire',
      summary: 'Deux façons de garder l’attention sur le texte.',
      steps: [
        'Choisissez {ui.focusMode} dans la barre d’état : les panneaux latéraux disparaissent et le texte se centre. Appuyez sur Échap pour en sortir.',
        'Choisissez {ui.typewriterMode} : la ligne que vous écrivez reste près du milieu de l’écran.'
      ],
      tips: ['Vous pouvez utiliser les deux modes en même temps.']
    },
    wordGoal: {
      title: 'Nombre de mots et objectifs',
      summary:
        'La barre d’état compte les mots de la page. Vous pouvez donner un objectif à chaque page et suivre votre progression.',
      steps: [
        'Choisissez {ui.setWordGoal} dans la barre d’état.',
        'Saisissez le nombre de mots visé et enregistrez l’objectif.',
        'La barre d’état montre où vous en êtes ; vous pouvez modifier ou retirer l’objectif à tout moment.'
      ],
      tips: ['Le panneau de contexte affiche aussi les mots écrits pendant la session en cours.']
    },
    fonts: {
      title: 'Les polices',
      summary:
        'Une police sert à toute l’interface et de police par défaut à vos documents. Certaines parties d’une page peuvent en utiliser une autre, comme dans un traitement de texte.',
      steps: [
        'Ouvrez {ui.settings} et choisissez {ui.fontPickerChange} sous {ui.fontPreference}. Cherchez ou parcourez les polices par famille, puis confirmez.',
        'Pour changer la police d’un passage, sélectionnez-le et choisissez une police dans {ui.markdownFont}, dans la barre de mise en forme.',
        'Choisissez {ui.markdownFontDefault} pour rendre au passage la police par défaut.'
      ],
      tips: [
        'Toutes les polices sont incluses dans Pecie et les exports PDF les intègrent : le PDF est identique sur tous les ordinateurs.',
        'Les exports DOCX, ODT et HTML gardent le texte, mais pas la police de chaque passage.'
      ]
    },
    images: {
      title: 'Les images',
      summary: 'Les images sont copiées dans le projet et voyagent donc avec lui.',
      steps: [
        'Choisissez {ui.markdownImage} dans la barre de mise en forme et un fichier PNG, JPG, WebP ou GIF.',
        'Écrivez le {ui.imageDialogAltText} : il décrit l’image aux personnes qui ne peuvent pas la voir.',
        'Choisissez {ui.imageDialogConfirm}. L’image apparaît dans le rendu et dans les exports.'
      ],
      tips: [
        'Si une page utilise des images de dossiers extérieurs au projet, Pecie propose {ui.externalImagesAction} pour que le projet reste complet.',
        'La même image insérée deux fois n’est conservée qu’une fois.'
      ]
    },
    visualBlocks: {
      title: 'Diagrammes, cartes mentales et graphiques',
      summary:
        'Pecie dessine des diagrammes, des cartes mentales et des graphiques à partir d’une courte description textuelle gardée dans la page.',
      steps: [
        'Choisissez {ui.visualBlocksMermaid}, {ui.visualBlocksMarkmap} ou {ui.visualBlocksChart} dans la barre de mise en forme.',
        'Modifiez l’exemple inséré par Pecie : noms, étapes, valeurs.',
        'Ouvrez le rendu pour voir le dessin. Les exports l’incluent comme image.'
      ],
      tips: [
        'Les légendes sous les diagrammes suivent la langue du projet, dans les rendus comme dans les exports.'
      ]
    },
    pageLinks: {
      title: 'Liens entre les pages',
      summary:
        'Écrivez le titre d’une autre page entre doubles crochets pour créer un lien vers elle.',
      steps: [
        'Tapez [[Titre de la page]] dans le texte. Pour afficher d’autres mots, écrivez [[Titre de la page|texte affiché]].',
        'Dans le rendu, choisissez le lien pour ouvrir cette page, à la souris ou au clavier.',
        'Ouvrez le panneau de contexte : {ui.backlinksTitle} liste les pages et les notes qui renvoient à la page que vous lisez.'
      ],
      tips: [
        'Un lien vers une page qui n’existe pas est signalé comme manquant : créez une page portant ce titre pour le compléter.',
        'Avant de supprimer une page, Pecie vous dit combien de liens vers elle cesseront de fonctionner.'
      ]
    },
    pageOutline: {
      title: 'Plan de la page',
      summary:
        'Les titres de la page forment un plan qui permet de se déplacer dans les textes longs.',
      steps: [
        'Écrivez les titres avec #, ## et ainsi de suite.',
        'Ouvrez {ui.documentOutline} dans le panneau de contexte.',
        'Choisissez un titre pour y aller, dans l’éditeur ou dans le rendu.'
      ],
      tips: []
    },
    pageMarkers: {
      title: 'Fins de page',
      summary:
        'Pour les formats paginés comme le PDF, Pecie peut indiquer où chaque page se terminera probablement.',
      steps: [
        'Choisissez {ui.showPageMarkers} dans la barre d’état.',
        'Lisez les repères dans le rendu : ils estiment l’emplacement des sauts de page.'
      ],
      tips: [
        'Les repères sont une estimation : la mise en page finale dépend de l’export. Les formats sans pages fixes, comme l’EPUB, n’en ont pas.'
      ]
    },
    structure: {
      title: 'La structure du projet',
      summary:
        'La structure, à gauche, contient pages et dossiers dans l’ordre de lecture. Les dossiers regroupent les pages ; les pages contiennent le texte.',
      steps: [
        'Choisissez {ui.newNode}, indiquez une page ou un dossier, donnez un titre et choisissez l’emplacement.',
        'Une nouvelle page peut commencer vide, à partir d’un modèle (chapitre, notes, scène) ou comme copie d’une autre page ({ui.newNodeContentSourceDuplicate}).',
        'Faites glisser pages et dossiers pour les réordonner ou les déplacer dans un autre dossier.',
        'Utilisez {ui.binderMoveInto} et {ui.binderMoveOut} pour changer de dossier sans glisser, et {ui.deleteNode} pour supprimer après confirmation.'
      ],
      tips: [
        'Supprimer un dossier supprime aussi les pages qu’il contient. Pecie indique combien avant la confirmation.'
      ]
    },
    structureKeyboard: {
      title: 'La structure au clavier',
      summary: 'Tout, dans la structure, fonctionne sans souris.',
      steps: [
        'Les flèches haut et bas passent d’un élément à l’autre ; Début et Fin vont au premier et au dernier.',
        'La flèche droite ouvre un dossier, la flèche gauche le ferme ou remonte au dossier parent.',
        'Entrée ouvre la page sélectionnée dans l’éditeur.',
        'Alt avec les flèches déplace l’élément : vers le haut, vers le bas, dans le dossier au-dessus ou hors de son dossier. Suppr le supprime après confirmation.'
      ],
      tips: []
    },
    pageDetails: {
      title: 'Détails de la page',
      summary:
        'Chaque page peut avoir un état, des étiquettes, un court résumé et un choix pour l’export.',
      steps: [
        'Ouvrez {ui.pageDetailsTitle} dans le panneau de contexte.',
        'Choisissez l’état : Brouillon, En cours, À relire ou Définitif.',
        'Ajoutez des {ui.pageDetailsTags}, séparées par des virgules, et écrivez un {ui.pageDetailsSummary}.',
        'Décochez {ui.pageDetailsIncludeInExport} pour les pages qui doivent rester hors du document fini.'
      ],
      tips: ['Le plan, le tableau de liège et la recherche utilisent ces détails.']
    },
    writingHub: {
      title: 'Espace d’écriture et notes',
      summary:
        'L’espace d’écriture rassemble notes, brouillons, sources et pièces jointes. Ils soutiennent votre travail et ne sont pas exportés.',
      steps: [
        'Ouvrez le dossier de l’espace d’écriture dans la structure et ajoutez des notes comme n’importe quelle page.',
        'Pour utiliser une note dans une page, faites-la glisser de la structure vers l’éditeur : son texte est ajouté là où vous la déposez.',
        'Gardez fichiers et documents dans le projet avec {ui.importAttachment}.'
      ],
      tips: []
    },
    outliner: {
      title: 'Plan',
      summary:
        'Un tableau de toutes les pages avec leur état, leurs étiquettes, leur dernière modification et leur choix d’export.',
      steps: [
        'Choisissez {ui.workspaceViewOutliner} parmi les vues.',
        'Parcourez le projet d’un coup d’œil et repérez les pages à travailler.',
        'Choisissez un titre pour sélectionner la page ; choisissez-le à nouveau pour l’ouvrir dans l’éditeur.'
      ],
      tips: []
    },
    corkboard: {
      title: 'Tableau de liège',
      summary:
        'Chaque page sous forme de carte avec son résumé, comme des fiches épinglées sur un tableau.',
      steps: [
        'Choisissez {ui.workspaceViewCorkboard} parmi les vues.',
        'Lisez les résumés pour vérifier le fil de l’ouvrage.',
        'Choisissez une carte pour sélectionner la page ; choisissez-la à nouveau pour l’ouvrir.'
      ],
      tips: ['Une carte sans résumé renvoie aux détails de la page, où vous pouvez en écrire un.']
    },
    scrivenings: {
      title: 'Texte continu',
      summary: 'Lisez et modifiez plusieurs pages à la suite, comme un seul texte.',
      steps: [
        'Choisissez {ui.workspaceViewScrivenings} parmi les vues.',
        'Choisissez les pages : {ui.scriveningsSelectAll}, {ui.scriveningsUseBinderSelection}, ou cochez-les une par une.',
        'Modifiez directement n’importe quelle page : chacune est enregistrée dans son propre fichier, toute seule ou avec Ctrl+S.',
        'Choisissez {ui.scriveningsOpenInEditor} pour continuer sur une page avec tous les outils de l’éditeur.'
      ],
      tips: []
    },
    search: {
      title: 'Recherche, filtres et recherches enregistrées',
      summary:
        'La recherche trouve des mots dans les titres, les pages, les notes, les noms des pièces jointes et le texte des documents de référence.',
      steps: [
        'Choisissez {ui.globalSearchTitle} dans le panneau de la structure et saisissez ce que vous cherchez.',
        'Affinez les résultats avec les {ui.searchFiltersLegend} : étiquette, état, type, date de modification ou modifications après un jalon.',
        'Choisissez {ui.savedSearchSave} pour garder une recherche fréquente ; elle est conservée dans le projet.'
      ],
      tips: ['Choisissez un résultat pour ouvrir la page ou le document où il a été trouvé.']
    },
    researchView: {
      title: 'La vue Recherche',
      summary:
        'Un espace pour les notes de recherche et les PDF, reliés au manuscrit mais tenus hors des exports.',
      steps: [
        'Choisissez {ui.workspaceViewResearch} parmi les vues.',
        'Créez une note avec {ui.researchCreateNoteAction} et choisissez son type : idée, méthodologique, écartée ou encadrement.',
        'Ajoutez des PDF avec {ui.researchImportPdfAction} et lisez-les à côté de vos notes.',
        'Reliez une note à un PDF ou à une page en précisant la relation : elle l’appuie, le contredit ou le prolonge.'
      ],
      tips: [
        'Les liens vers les pages apparaissent dans le panneau de contexte de la page concernée.'
      ]
    },
    referenceDocuments: {
      title: 'Documents de référence',
      summary:
        'Gardez dans le projet PDF, livres numériques, tableurs, présentations et documents texte, et lisez-les à côté de votre page.',
      steps: [
        'Dans le panneau de contexte, choisissez {ui.importAttachment} ou déposez-y les fichiers.',
        'Choisissez un document : il s’ouvre à côté de l’éditeur. Les PDF ont la navigation par page et le zoom, les livres numériques les chapitres, les tableurs les feuilles.',
        'Choisissez {ui.referenceOpenExternal} pour les formats que Pecie ne peut pas afficher.'
      ],
      tips: [
        'Chaque fichier peut peser jusqu’à 500 Mo. La recherche trouve aussi les mots dans ces documents.'
      ]
    },
    citations: {
      title: 'Citations et bibliographie',
      summary:
        'Citez vos sources avec les clés d’un fichier de bibliographie ; les exports en font des citations et une bibliographie dans le style choisi.',
      steps: [
        'Gardez vos sources dans le projet, dans citations/references.bib (BibTeX) ou dans un fichier CSL JSON.',
        'Choisissez {ui.markdownCitation} dans la barre de mise en forme, ou tapez @ : Pecie propose les clés correspondantes.',
        'Dans le panneau de contexte, {ui.citationProfilesTitle} fixe le style de citation du projet et liste les problèmes à corriger avant l’export.'
      ],
      tips: ['Le titre de la bibliographie suit la langue du projet.']
    },
    timeline: {
      title: 'Chronologie et jalons',
      summary:
        'La chronologie liste les versions du projet : points de sauvegarde créés quand vous enregistrez à la main, jalons que vous nommez et restaurations.',
      steps: [
        'Choisissez {ui.workspaceViewTimeline} parmi les vues.',
        'Choisissez {ui.timelineCreateMilestone}, donnez-lui un nom clair et, si vous le souhaitez, une note : par exemple « Brouillon envoyé à la directrice ».',
        'Si un événement est signalé comme incohérent, choisissez {ui.timelineRepair}.'
      ],
      tips: ['Un jalon demande au moins une modification depuis le précédent.']
    },
    compareRestore: {
      title: 'Comparer et restaurer des versions',
      summary:
        'Comparez une page avec une version antérieure et récupérez la page entière ou seulement un passage.',
      steps: [
        'Choisissez {ui.comparePreviousVersion}, depuis la chronologie ou le panneau de contexte.',
        'Lisez les différences entre la version antérieure et la version actuelle.',
        'Choisissez {ui.restoreThisVersion} pour récupérer toute la page, ou sélectionnez un passage et choisissez {ui.restoreSelectedText}.'
      ],
      tips: [
        'Restaurer n’efface jamais l’historique : la version actuelle reste dans la chronologie.'
      ]
    },
    expertTools: {
      title: 'Outils experts',
      summary:
        'Pour les utilisateurs avancés : l’historique technique du projet, des marqueurs sur les versions, une réinitialisation guidée de tout le projet et les journaux de l’application.',
      steps: [
        'Activez le {ui.expertModeTitle} dans {ui.settings}.',
        'Dans le projet, ouvrez {ui.moreActions} et choisissez {ui.expertToolsTitle}.',
        'Utilisez les onglets {ui.expertTabHistory}, {ui.expertTabTags}, {ui.expertTabReset} et {ui.expertTabLogs}.'
      ],
      tips: [
        'La réinitialisation guidée montre chaque fichier qui change et vous demande de taper le titre du projet. Le travail pas encore enregistré est d’abord conservé dans un point de sauvegarde.'
      ]
    },
    export: {
      title: 'Export',
      summary:
        'Pecie exporte en PDF, DOCX, ODT, RTF, EPUB, LaTeX, JATS XML, TEI XML, Markdown et texte brut.',
      steps: [
        'Choisissez {ui.export} dans l’en-tête.',
        'Choisissez le {ui.format} et la {ui.scope} : {ui.currentDocument} ou {ui.wholeProject}.',
        'Vérifiez le {ui.exportProfile} et le {ui.outputPath}, que Pecie propose à partir du titre.',
        'Choisissez {ui.startExport}.'
      ],
      tips: [
        'Les pages que leurs détails excluent de l’export restent en dehors.',
        'S’il manque quelque chose, le message dit quoi et comment y remédier.'
      ]
    },
    exportPreview: {
      title: 'Aperçu avant l’export',
      summary: 'Voyez le résultat avant que le fichier soit écrit.',
      steps: [
        'Dans la fenêtre d’export, activez {ui.exportPreviewBeforeSave}.',
        'Lancez l’export : l’aperçu s’ouvre d’abord, page par page.',
        'Choisissez {ui.exportPreviewConfirm} pour écrire le fichier, ou {ui.exportPreviewModify} pour revenir en arrière et changer quelque chose.'
      ],
      tips: [
        'Le choix est mémorisé pour chaque profil d’export. Le mode d’aperçu le plus léger désactive l’aperçu complet.'
      ]
    },
    exportComponents: {
      title: 'Composants d’export',
      summary:
        'Les moteurs qui produisent les fichiers sont inclus dans Pecie. Certains profils facultatifs demandent des composants supplémentaires installés sur l’ordinateur.',
      steps: [
        'Ouvrez {ui.settings} et choisissez {ui.exportRuntimeSettingsTitle}.',
        'Lisez quels composants sont inclus et lesquels manquent.',
        'Après avoir installé un composant, choisissez {ui.exportRuntimeRefresh}.'
      ],
      tips: ['Pecie ne télécharge jamais rien en arrière-plan.']
    },
    share: {
      title: 'Partager un projet en toute sécurité',
      summary:
        'Créez un paquet du projet pour quelqu’un d’autre, et importez les paquets que vous recevez.',
      steps: [
        'Choisissez {ui.shareTitle} dans l’en-tête.',
        'Choisissez ce qu’il faut inclure : seulement la version actuelle, ou aussi les informations de la chronologie, l’historique complet ou certains jalons.',
        'Choisissez {ui.sharePreviewAction} pour voir ce qui entre et ce qui reste dehors, puis {ui.shareCreateAction}.',
        'Pour ouvrir un paquet, choisissez {ui.shareImportAction}, le fichier .pe-share et le mode d’importation.'
      ],
      tips: [
        'Un paquet avec historique peut rendre récupérable un texte supprimé par le passé. La vérification de confidentialité vous prévient avant de le créer.'
      ]
    },
    settingsGeneral: {
      title: 'Espace de travail, auteur et langue',
      summary:
        'Les {ui.settings} regroupent vos préférences. Ouvrez-les depuis l’écran d’accueil ou, dans un projet, depuis {ui.moreActions}.',
      steps: [
        'Changez le {ui.workspaceLabel} où sont créés les nouveaux projets.',
        'Mettez à jour votre profil d’auteur.',
        'Choisissez la {ui.uiLanguage} : italien, anglais, allemand, espagnol, français, néerlandais, polonais ou portugais.',
        'Choisissez {ui.save} pour garder les changements, ou {ui.cancel} pour les abandonner.'
      ],
      tips: []
    },
    appearance: {
      title: 'Thème, zoom et police',
      summary: 'Réglez l’apparence de Pecie : clair ou sombre, taille et police.',
      steps: [
        'Choisissez le {ui.theme} : clair, sombre ou identique à celui du système.',
        'Choisissez le {ui.uiZoom} pour tout agrandir ou réduire.',
        'Choisissez la {ui.fontPreference} ; les polices conçues pour la lisibilité sont regroupées.'
      ],
      tips: [
        'Les changements s’affichent dès que vous choisissez ; {ui.cancel} rétablit l’apparence précédente.'
      ]
    },
    previewModes: {
      title: 'Modes d’aperçu',
      summary: 'Choisissez la quantité de travail de l’aperçu, selon votre ordinateur.',
      steps: [
        'Ouvrez {ui.settings} et choisissez {ui.previewSettingsTitle}.',
        'Choisissez un {ui.previewModeLabel} : le plus léger pour les ordinateurs anciens, le complet pour les aperçus les plus fidèles.'
      ],
      tips: [
        'Le mode le plus léger garde les repères de fin de page mais désactive certains aperçus, dont l’aperçu complet de l’export.'
      ]
    },
    privacyData: {
      title: 'Données et confidentialité',
      summary:
        'Voyez ce que Pecie conserve sur votre ordinateur et faites le ménage dans ce qui ne sert pas.',
      steps: [
        'Ouvrez {ui.settings} et choisissez {ui.privacyDashboardTitle}.',
        'Lisez la liste : chaque élément indique s’il peut contenir des données sensibles et s’il peut être supprimé.',
        'Lancez un nettoyage, par exemple des journaux ou des caches. Pecie demande d’abord confirmation.',
        'Avant de désinstaller Pecie, {ui.prepareUninstall} supprime ses paramètres, le profil d’auteur et les journaux.'
      ],
      tips: ['Les nettoyages ne touchent jamais au texte de vos projets.']
    },
    plugins: {
      title: 'Extensions',
      summary:
        'Les extensions ajoutent des fonctions à Pecie. Elles tournent isolées et ne reçoivent que les autorisations qu’elles déclarent.',
      steps: [
        'Ouvrez {ui.settings} et choisissez {ui.pluginManagerTitle}.',
        'Choisissez {ui.pluginPackInstall} et ouvrez un fichier .pe-plugin. Avant l’installation, Pecie montre qui a créé l’extension, ce qu’elle peut modifier et quand elle s’exécute.',
        'Lisez les autorisations de chaque extension, puis activez-la ou désactivez-la.'
      ],
      tips: [
        'Une extension qui pose problème est listée avec la raison et n’est pas chargée.',
        'Après une mise à jour, la version précédente est conservée : un bouton la restaure.',
        'Si les fichiers d’une extension installée changent, Pecie ne l’exécute plus tant que vous ne l’avez pas réinstallée.'
      ]
    },
    aiAssistants: {
      title: 'Assistants IA',
      summary:
        'Un assistant comme Claude ou Codex peut travailler sur un projet via MCP, si vous le souhaitez. Tout est désactivé tant que vous n’activez pas un projet.',
      steps: [
        'Ouvrez {ui.settings} et choisissez {ui.assistantsTitle}.',
        'À côté du projet, choisissez {ui.assistantsRead} ou {ui.assistantsWrite}.',
        'Sous {ui.assistantsConnect}, choisissez votre assistant et copiez le texte. Pour Claude Code, exécutez-le dans un terminal ; pour les autres, ajoutez-le à leur fichier de configuration et redémarrez-les.',
        'Demandez à l’assistant quelque chose sur le projet, par exemple quelles pages restent à relire.'
      ],
      tips: [
        'Tout se passe sur cet ordinateur : Pecie n’ouvre aucune connexion. C’est l’assistant qui démarre le serveur de Pecie, même quand Pecie est fermé. Ce qu’il lit est envoyé à l’entreprise qui le gère.',
        'Avec {ui.assistantsWrite}, il peut ajouter des pages, modifier leur texte et leurs détails, créer des jalons et exporter avec les profils du projet. Il ne peut rien supprimer ni déplacer, ni remplacer un fichier exporté.',
        'La {ui.timelineTitle} garde une version d’avant sa première modification et une après chaque modification d’un texte, pour comparer et revenir en arrière.',
        'S’il modifie la page que vous écrivez, votre texte reste ; sa version est dans la {ui.timelineTitle}.',
        'Choisissez {ui.assistantsOff} et l’assistant perd aussitôt l’accès.'
      ]
    },
    templatePacks: {
      title: 'Packs de modèles',
      summary:
        'Les packs de modèles apportent des profils d’export prêts, avec les modèles et les styles qu’ils utilisent. Ils se présentent sous forme de fichiers .pe-template.',
      steps: [
        'Ouvrez {ui.settings} et choisissez {ui.templatePacksTitle}.',
        'Choisissez {ui.templatePacksInstall} et sélectionnez le fichier .pe-template. Pecie vérifie chaque fichier du pack avant de l’installer.',
        'Si le pack apporte des structures de projet, vous les trouvez parmi les cartes de {ui.template} lors de la création d’un projet. Le nouveau projet contient déjà les profils et les styles de texte du pack.',
        'Avec un projet ouvert, choisissez {ui.templatePacksAddToProject} : les profils du pack sont copiés dans le projet et apparaissent dans {ui.export}.',
        'Si le pack apporte des styles de texte, placez le curseur dans un paragraphe ou sélectionnez des mots, puis choisissez un style dans {ui.markdownStyle}, dans la barre de mise en forme. {ui.markdownStyleNone} le retire. Les styles apparaissent aussi dans vos exports pour Word, LibreOffice, PDF, le web et les livres numériques.',
        'Après une mise à jour, le bouton portant le numéro de la version précédente la rétablit ; {ui.templatePacksRemove} retire le pack de Pecie.',
        'Pour vérifier de qui vient un pack, choisissez {ui.publisherKeysAdd} sous {ui.publisherKeysTitle}, sélectionnez le fichier de clé reçu de l’éditeur et comparez le code affiché avec le sien.',
        'Si une organisation gère cet ordinateur, ses règles s’affichent ici : quels packs et extensions sont autorisés et quels éditeurs sont de confiance pour tout le monde.'
      ],
      tips: [
        'Un pack peut apporter la page, les en-têtes et les styles des fichiers PDF, DOCX et ODT, ainsi qu’un modèle pour le texte brut.',
        'Un pack peut aussi mettre en page le PDF page par page : couverture, table des matières, titres courants, ouvertures de chapitre et codes QR, remplis avec les données du projet.',
        'Un pack dont des fichiers manquent, ont été modifiés ou ne sont pas sûrs est refusé, et ce qui est déjà installé reste tel quel.'
      ]
    },
    expertMode: {
      title: 'Mode expert',
      summary:
        'Le mode expert débloque les outils avancés. Il est désactivé au départ et peut être désactivé à nouveau à tout moment.',
      steps: [
        'Ouvrez {ui.settings} et choisissez {ui.expertModeTitle}.',
        'Choisissez {ui.expertModeToggle} et enregistrez.'
      ],
      tips: [
        'Chaque outil affiche son niveau de risque, et les actions sensibles demandent toujours confirmation.'
      ]
    },
    helpAndSupport: {
      title: 'Aide, signalement des problèmes et soutien',
      summary:
        'Ce guide, les visites guidées, les signalements de problèmes et le projet derrière Pecie.',
      steps: [
        'Ouvrez le {ui.guideCenterTitle} à tout moment : il contient ce manuel, les visites guidées, le guide Markdown et les raccourcis.',
        'Pour signaler un problème, ouvrez {ui.settings} et choisissez {ui.sendBugReport} : votre messagerie s’ouvre, avec le journal en pièce jointe quand c’est possible.',
        '{ui.info} affiche la version de Pecie.'
      ],
      tips: [
        'Pecie est gratuit. Une fois par mois, une courte invitation vous demande si vous souhaitez le soutenir ; vous pouvez toujours la fermer.'
      ]
    }
  },
  markdown: {
    intro: [
      'Les pages de Pecie sont du texte simple écrit en Markdown : quelques marques comme # ou ** indiquent ce qui est un titre, ce qui est en gras, ce qui est une liste. Vous pouvez taper les marques vous-même ou laisser la barre de mise en forme les écrire.',
      'Chaque exemple montre à gauche ce que vous tapez et à droite le résultat. Sélectionnez un exemple pour le copier.'
    ],
    sections: [
      {
        title: 'Syntaxe de base',
        intro:
          'Ces marques fonctionnent partout : dans le rendu et dans tous les formats d’export.',
        items: [
          {
            title: 'Titres',
            description:
              'Un à six # suivis d’une espace. Les titres forment le plan de la page et la table des matières des exports.',
            snippet: '# Titre du chapitre\n## Section\n### Sous-section'
          },
          {
            title: 'Paragraphes et retours à la ligne',
            description:
              'Laissez une ligne vide entre les paragraphes. Un simple retour à la ligne reste dans le même paragraphe.',
            snippet: 'Premier paragraphe, sur une ligne.\n\nDeuxième paragraphe,\nqui continue ici.'
          },
          {
            title: 'Gras et italique',
            description:
              'Deux astérisques pour le gras, un tiret bas ou un astérisque pour l’italique. Les deux se combinent.',
            snippet: '**texte en gras**\n_texte en italique_\n**_gras et italique_**'
          },
          {
            title: 'Listes',
            description:
              'Un tiret et une espace ouvrent une puce ; un nombre et un point, une liste numérotée. Indentez de quatre espaces pour imbriquer.',
            snippet:
              '- Premier point\n- Deuxième point\n    - Détail\n\n1. Première étape\n2. Deuxième étape'
          },
          {
            title: 'Citations',
            description: 'Commencez la ligne par > pour détacher un passage en citation.',
            snippet: '> Écrire, c’est réécrire.'
          },
          {
            title: 'Liens',
            description: 'Les mots à afficher entre crochets, l’adresse entre parenthèses.',
            snippet: '[Site du projet](https://example.com)\n<https://example.com>'
          },
          {
            title: 'Images',
            description:
              'Comme un lien précédé d’un point d’exclamation. Les mots entre crochets décrivent l’image aux personnes qui ne peuvent pas la voir. La barre de mise en forme copie l’image dans le projet pour vous.',
            snippet: '![Couverture de la première édition](assets/images/cover.png)',
            rendered: false
          },
          {
            title: 'Séparateur',
            description:
              'Trois tirets sur une ligne à part tracent un trait entre deux parties du texte.',
            snippet: 'Fin de la première partie.\n\n---\n\nDébut de la deuxième partie.'
          }
        ]
      },
      {
        title: 'Syntaxe étendue',
        intro:
          'Très répandue et prise en charge par les exports de Pecie. Certaines marques dépendent du format final : vérifiez l’aperçu d’export.',
        items: [
          {
            title: 'Notes de bas de page',
            description:
              'Un appel dans le texte et la note plus bas, après une ligne vide. Les exports numérotent les notes pour vous.',
            snippet: 'Comme le montrent les archives[^1].\n\n[^1]: Archives municipales, carton 12.'
          },
          {
            title: 'Tableaux',
            description:
              'Des cellules séparées par | et une ligne de tirets sous l’en-tête. Les deux-points fixent l’alignement. La barre de mise en forme construit le tableau pour vous.',
            snippet:
              '| Chapitre | Mots | État |\n| :--- | ---: | :---: |\n| Un | 3200 | Définitif |\n| Deux | 1850 | Brouillon |'
          },
          {
            title: 'Listes de contrôle',
            description:
              'Une liste avec [ ] ou [x] au début de chaque élément. Pratique pour les relectures et les tâches.',
            snippet:
              '- [x] Brouillon terminé\n- [ ] Vérifier les citations\n- [ ] Lire à voix haute'
          },
          {
            title: 'Barré, surligné et souligné',
            description:
              'Deux tildes barrent le texte, deux signes égal le surlignent. Le souligné n’a pas de marque Markdown : Pecie l’écrit avec <u>.',
            snippet: '~~texte retiré~~\n==texte surligné==\n<u>texte souligné</u>',
            rendered: false
          },
          {
            title: 'Exposant et indice',
            description:
              'Entre accents circonflexes pour l’exposant, entre tildes simples pour l’indice.',
            snippet: 'E = mc^2^\nH~2~O',
            rendered: false
          },
          {
            title: 'Code',
            description:
              'Des accents graves pour un court morceau de code dans une phrase ; trois accents graves sur des lignes à part pour un bloc. Ajoutez le langage après ceux d’ouverture.',
            snippet: 'Lancez d’abord `npm install`.\n\n```json\n{ "title": "Mon livre" }\n```'
          },
          {
            title: 'Afficher une marque telle quelle',
            description:
              'Placez une barre oblique inversée avant une marque pour l’afficher au lieu de l’utiliser pour la mise en forme.',
            snippet: '\\*pas en italique\\*\n\\# pas un titre'
          }
        ]
      },
      {
        title: 'Propre à Pecie',
        intro:
          'Des marques que Pecie ajoute au Markdown pour les liens, les citations, les polices et les dessins.',
        items: [
          {
            title: 'Liens entre les pages',
            description:
              'Le titre d’une autre page du projet entre doubles crochets. Après une | vous pouvez écrire d’autres mots à afficher.',
            snippet: 'Voir [[Chapitre 2]] et [[Notes sur les sources|mes notes]].',
            rendered: false
          },
          {
            title: 'Citations bibliographiques',
            description:
              '@ suivi de la clé d’une source de votre bibliographie, entre crochets. Les exports écrivent la citation dans le style choisi.',
            snippet: 'C’est bien connu [@smith2020, p. 12].',
            rendered: false
          },
          {
            title: 'Police d’un passage',
            description:
              'La barre de mise en forme écrit cette marque quand vous choisissez une police pour les mots sélectionnés. Les exports PDF conservent la police.',
            snippet: '[une autre voix]{.font-lora}'
          },
          {
            title: 'Diagrammes',
            description:
              'Un bloc de code marqué mermaid devient un diagramme dans le rendu et dans les exports. La barre de mise en forme insère un exemple prêt à l’emploi.',
            snippet: '```mermaid\nflowchart LR\n  Idée --> Brouillon --> Relecture\n```',
            rendered: false
          }
        ]
      }
    ],
    notes: [
      'Titres, listes, liens, citations, notes, tableaux et blocs de code s’affichent correctement dans tous les formats d’export.',
      'Le surligné, l’exposant, l’indice et les listes de contrôle dépendent du format : vérifiez l’aperçu avant l’export final.'
    ]
  },
  shortcuts: {
    note: 'Sur macOS, utilisez Cmd là où cette liste indique Ctrl.',
    editingTitle: 'Écriture et mise en forme',
    structureTitle: 'Structure et navigation',
    labels: {
      save: 'Enregistrer et créer un point de sauvegarde',
      heading: 'Titre',
      bold: 'Gras',
      italic: 'Italique',
      underline: 'Souligné',
      strikethrough: 'Barré',
      bullets: 'Liste à puces',
      numbered: 'Liste numérotée',
      checklist: 'Liste de contrôle',
      quote: 'Citation',
      link: 'Lien',
      image: 'Insérer une image',
      citation: 'Citation bibliographique',
      footnote: 'Note de bas de page',
      inlineCode: 'Code en ligne',
      codeBlock: 'Bloc de code',
      highlight: 'Surligné',
      superscript: 'Exposant',
      subscript: 'Indice',
      table: 'Insérer un tableau',
      structureMove: 'Élément précédent ou suivant de la structure',
      structureFirstLast: 'Premier ou dernier élément',
      structureOpenClose: 'Ouvrir ou fermer un dossier',
      structureOpenPage: 'Ouvrir la page sélectionnée',
      structureReorder: 'Déplacer l’élément sélectionné',
      structureDelete: 'Supprimer l’élément sélectionné',
      leaveFocus: 'Quitter le mode focus, fermer une fenêtre'
    },
    keyNames: {
      Ctrl: 'Ctrl',
      Shift: 'Maj',
      Alt: 'Alt',
      Home: 'Début',
      End: 'Fin',
      Enter: 'Entrée',
      Delete: 'Suppr',
      Escape: 'Échap'
    }
  }
}
