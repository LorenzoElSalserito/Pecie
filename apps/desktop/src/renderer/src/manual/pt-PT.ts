import type { ManualContent } from './structure'

/** O manual em português europeu. */
export const manualPtPT: ManualContent = {
  intro:
    'Todas as funções do Pecie, capítulo a capítulo: para que servem, como se usam e o que convém saber.',
  searchLabel: 'Pesquisar no manual',
  searchEmpty: 'Nenhum tema corresponde à pesquisa.',
  chaptersLabel: 'Capítulos',
  stepsHeading: 'Como fazer',
  tipsHeading: 'Convém saber',
  chapters: {
    start: {
      title: 'Primeiros passos',
      intro:
        'Configure o Pecie uma vez, crie o primeiro projeto e volte a encontrar os seus projetos.'
    },
    writing: {
      title: 'Escrever',
      intro: 'O editor, as suas ferramentas e tudo o que ajuda a escrever uma página.'
    },
    organizing: {
      title: 'Organizar o projeto',
      intro: 'Dê uma estrutura ao projeto, descreva cada página e veja a obra de vários ângulos.'
    },
    research: {
      title: 'Investigação e fontes',
      intro: 'Mantenha notas, PDF, documentos de referência e citações junto ao texto.'
    },
    history: {
      title: 'Histórico e versões',
      intro:
        'Cada versão guardada continua disponível: é possível comparar, recuperar e assinalar os momentos importantes.'
    },
    output: {
      title: 'Exportação e partilha',
      intro: 'Transforme o projeto em ficheiros finais ou entregue-o a outra pessoa em segurança.'
    },
    settings: {
      title: 'Definições e ajuda',
      intro: 'Adapte o Pecie à sua forma de trabalhar e cuide dos dados locais.'
    }
  },
  topics: {
    firstRun: {
      title: 'O primeiro arranque',
      summary:
        'Da primeira vez que o Pecie é aberto, uma breve configuração pergunta onde guardar os projetos e quem é o autor. Ambas as coisas podem ser alteradas mais tarde em {ui.settings}.',
      steps: [
        'Escolha a {ui.workspaceLabel}: é aí que os novos projetos são criados.',
        'Preencha o perfil de autor. O {ui.authorName} é obrigatório; a função, a instituição e o departamento são opcionais.',
        'Escolha o idioma da interface e o tema e confirme. O Pecie abre o ecrã inicial.'
      ],
      tips: [
        'O Pecie arranca no idioma do sistema quando este é um dos oito que conhece.',
        'O perfil de autor é reutilizado em todos os projetos, por exemplo nas folhas de rosto.'
      ]
    },
    createProject: {
      title: 'Criar um projeto',
      summary:
        'Um projeto é uma pasta terminada em .pe que guarda páginas, notas, anexos e histórico. Cria-se no ecrã inicial.',
      steps: [
        'Escreva o {ui.projectTitle}. O Pecie propõe a partir dele o nome da pasta.',
        'Escolha um {ui.template} entre os cartões; o painel à direita explica o que cada um prepara.',
        'Escolha o {ui.projectLanguage}: os títulos das páginas e os textos iniciais do projeto são escritos nesse idioma.',
        'Verifique a {ui.destinationDirectory}, altere-a com {ui.browse} se for preciso e escolha {ui.startWriting}.'
      ],
      tips: [
        'O idioma do projeto pode ser diferente do da interface: é possível escrever em neerlandês com o Pecie em português.',
        'Tudo fica no computador. Nada é enviado pela internet.'
      ]
    },
    templates: {
      title: 'Modelos',
      summary:
        'Cada modelo começa o projeto com uma estrutura adequada a um tipo de trabalho: projeto em branco, tese, artigo científico, livro ou ensaio, manual, revista, artigo, guião de vídeo ou argumento.',
      steps: [
        'Leia o cartão de um modelo: «Ideal para», «Estrutura inicial» e «O que prepara» descrevem-no.',
        'Escolha o mais próximo. Cada página e pasta que ele cria pode ser renomeada, movida ou eliminada.',
        'Preencha os campos entre parênteses retos, como [Departamento], na folha de rosto ou na ficha do projeto.'
      ],
      tips: [
        'Todos os modelos incluem um centro de escrita para notas e material de trabalho que não é exportado.',
        'As páginas acrescentadas mais tarde também começam no idioma do projeto.'
      ]
    },
    openProjects: {
      title: 'Abrir projetos e projetos recentes',
      summary:
        'O ecrã inicial mostra os projetos recentes e permite abrir qualquer outra pasta de projeto.',
      steps: [
        'Escolha um projeto recente, ou {ui.quickResume} para voltar ao último.',
        'Para abrir um projeto que não está na lista, escolha {ui.openExisting} e selecione a respetiva pasta .pe.',
        'Retire um projeto da lista com o botão ao lado. A pasta não é tocada.'
      ],
      tips: [
        'Um projeto recente cuja pasta foi movida ou eliminada aparece como indisponível, com o motivo.',
        'Dentro de um projeto, {ui.moreActions} oferece {ui.openAnotherProject} e {ui.newProject}.'
      ]
    },
    manageProjects: {
      title: 'Arquivar, restaurar e eliminar projetos',
      summary: '{ui.manageProjects} mantém curta a lista de projetos ativos sem perder nada.',
      steps: [
        'No ecrã inicial, escolha {ui.manageProjects}.',
        'Escolha {ui.archiveProject} para tirar um projeto da lista ativa; {ui.restoreProject} trá-lo de volta.',
        'Escolha {ui.deleteProject} apenas para apagar a pasta do projeto do disco. O Pecie pede confirmação antes.'
      ],
      tips: [
        'Eliminar apaga todas as páginas, anexos e o histórico do projeto e não pode ser anulado. Em caso de dúvida, arquive-o.'
      ]
    },
    recoverProject: {
      title: 'Recuperar um projeto danificado',
      summary:
        'Se faltarem os ficheiros que descrevem um projeto ou não puderem ser lidos, o Pecie explica o problema e pode reconstruir os textos num novo projeto.',
      steps: [
        'Abra o projeto como de costume. Se não abrir, uma janela lista os problemas encontrados.',
        'Escolha {ui.recoveryAction}. O Pecie cria um novo projeto ao lado do danificado, com os textos encontrados em docs/ e research/.',
        'Abra o novo projeto e leia o relatório de recuperação: indica o que foi recuperado e o que não foi.'
      ],
      tips: [
        'A pasta danificada nunca é alterada, por isso ainda é possível tentar outras formas de a recuperar.'
      ]
    },
    editor: {
      title: 'O espaço de trabalho',
      summary:
        'Dentro de um projeto, a janela tem três zonas: a estrutura à esquerda, o editor ao centro e o painel de contexto à direita.',
      steps: [
        'Selecione uma página na estrutura para a abrir no editor.',
        'Use {ui.showStructure} e {ui.showContextPanel} para mostrar ou ocultar os painéis laterais quando precisar de mais espaço.',
        'Mude de vista com os separadores no topo: {ui.workspaceViewEditor}, {ui.workspaceViewResearch}, {ui.workspaceViewTimeline}, {ui.workspaceViewOutliner}, {ui.workspaceViewCorkboard} e {ui.workspaceViewScrivenings}.'
      ],
      tips: ['{ui.backToProjects} regressa ao ecrã inicial; o trabalho é guardado antes.']
    },
    formatting: {
      title: 'Formatar o texto',
      summary:
        'As páginas escrevem-se em Markdown, texto simples com marcas leves para títulos, ênfase e listas. A barra de formatação escreve as marcas automaticamente.',
      steps: [
        'Selecione algumas palavras ou coloque o cursor onde quer escrever.',
        'Escolha um botão da barra de formatação: título, negrito, itálico, listas, citação, ligação, nota de rodapé, tabela e mais.',
        'Ou use o teclado: cada botão mostra o seu atalho, como Ctrl+B para o negrito (Cmd+B no macOS).'
      ],
      tips: [
        'A secção {ui.guideCenterSectionMarkdown} deste guia mostra cada marca com um exemplo para copiar.'
      ]
    },
    editorViews: {
      title: 'Escrever, pré-visualizar ou ambos',
      summary:
        'O editor mostra o texto tal como é escrito, tal como vai aparecer, ou ambos lado a lado.',
      steps: [
        'Escolha {ui.editorViewWrite} para escrever o texto Markdown.',
        'Escolha {ui.editorViewPreview} para ler a página formatada, com imagens, tabelas e diagramas.',
        'Escolha {ui.editorViewSplit} para escrever de um lado e ver o resultado do outro.'
      ],
      tips: ['Na pré-visualização, uma ligação para outra página abre essa página.']
    },
    saving: {
      title: 'Guardar',
      summary:
        'O Pecie guarda a página sozinho enquanto se escreve. Guardar manualmente regista também uma versão na cronologia.',
      steps: [
        'Escreva: após uma breve pausa, a página é guardada automaticamente.',
        'Escolha {ui.saveNow} ou prima Ctrl+S (Cmd+S no macOS) ao chegar a um ponto que valha a pena manter: o Pecie guarda e regista um ponto de restauro.',
        'Observe a barra de estado: indica quando há alterações por guardar e quando a página foi guardada.'
      ],
      tips: [
        'Se uma gravação falhar, o texto fica no editor e o Pecie explica porquê. Nada se perde.'
      ]
    },
    focusModes: {
      title: 'Modo foco e modo máquina de escrever',
      summary: 'Duas formas de manter a atenção no texto.',
      steps: [
        'Escolha {ui.focusMode} na barra de estado: os painéis laterais desaparecem e o texto fica ao centro. Prima Esc para sair.',
        'Escolha {ui.typewriterMode}: a linha em que se escreve mantém-se perto do centro do ecrã.'
      ],
      tips: ['Os dois modos podem ser usados ao mesmo tempo.']
    },
    wordGoal: {
      title: 'Contagem de palavras e metas',
      summary:
        'A barra de estado conta as palavras da página. É possível dar uma meta a cada página e acompanhar o progresso.',
      steps: [
        'Escolha {ui.setWordGoal} na barra de estado.',
        'Escreva o número de palavras pretendido e guarde a meta.',
        'A barra de estado mostra o progresso; a meta pode ser alterada ou removida a qualquer momento.'
      ],
      tips: ['O painel de contexto mostra também as palavras escritas na sessão atual.']
    },
    fonts: {
      title: 'Tipos de letra',
      summary:
        'Um tipo de letra serve para toda a interface e como tipo de letra predefinido dos documentos. Partes de uma página podem usar outro, como num processador de texto.',
      steps: [
        'Abra {ui.settings} e escolha {ui.fontPickerChange} em {ui.fontPreference}. Pesquise ou percorra os tipos de letra por família e confirme.',
        'Para mudar o tipo de letra de um excerto, selecione-o e escolha um tipo de letra em {ui.markdownFont}, na barra de formatação.',
        'Escolha {ui.markdownFontDefault} para devolver ao excerto o tipo de letra predefinido.'
      ],
      tips: [
        'Todos os tipos de letra vêm incluídos no Pecie e as exportações em PDF incorporam-nos, por isso o PDF fica igual em qualquer computador.',
        'As exportações em DOCX, ODT e HTML mantêm o texto, mas não o tipo de letra de cada excerto.'
      ]
    },
    images: {
      title: 'Imagens',
      summary: 'As imagens são copiadas para dentro do projeto e viajam com ele.',
      steps: [
        'Escolha {ui.markdownImage} na barra de formatação e selecione um ficheiro PNG, JPG, WebP ou GIF.',
        'Escreva o {ui.imageDialogAltText}: descreve a imagem a quem não a consegue ver.',
        'Escolha {ui.imageDialogConfirm}. A imagem aparece na pré-visualização e nas exportações.'
      ],
      tips: [
        'Se uma página usar imagens de pastas fora do projeto, o Pecie propõe {ui.externalImagesAction} para que o projeto fique completo.',
        'A mesma imagem inserida duas vezes é guardada uma só vez.'
      ]
    },
    visualBlocks: {
      title: 'Diagramas, mapas mentais e gráficos',
      summary:
        'O Pecie desenha diagramas, mapas mentais e gráficos a partir de uma breve descrição em texto guardada na página.',
      steps: [
        'Escolha {ui.visualBlocksMermaid}, {ui.visualBlocksMarkmap} ou {ui.visualBlocksChart} na barra de formatação.',
        'Altere o exemplo que o Pecie insere: nomes, passos, valores.',
        'Abra a pré-visualização para ver o desenho. As exportações incluem-no como imagem.'
      ],
      tips: [
        'As legendas dos diagramas seguem o idioma do projeto, nas pré-visualizações e nas exportações.'
      ]
    },
    pageLinks: {
      title: 'Ligações entre páginas',
      summary:
        'Escreva o título de outra página entre parênteses retos duplos para criar uma ligação para ela.',
      steps: [
        'Escreva [[Título da página]] no texto. Para mostrar outras palavras, escreva [[Título da página|texto mostrado]].',
        'Na pré-visualização, escolha a ligação para abrir essa página, com o rato ou o teclado.',
        'Abra o painel de contexto: {ui.backlinksTitle} lista as páginas e notas que ligam à página em leitura.'
      ],
      tips: [
        'Uma ligação para uma página que não existe aparece como em falta: crie uma página com esse título para a completar.',
        'Antes de eliminar uma página, o Pecie indica quantas ligações para ela deixarão de funcionar.'
      ]
    },
    pageOutline: {
      title: 'Estrutura da página',
      summary: 'Os títulos da página formam um índice que ajuda a percorrer textos longos.',
      steps: [
        'Escreva os títulos com #, ## e assim por diante.',
        'Abra {ui.documentOutline} no painel de contexto.',
        'Escolha um título para ir até ele, no editor ou na pré-visualização.'
      ],
      tips: []
    },
    pageMarkers: {
      title: 'Fins de página',
      summary:
        'Nos formatos paginados, como o PDF, o Pecie pode mostrar onde cada página deverá terminar.',
      steps: [
        'Escolha {ui.showPageMarkers} na barra de estado.',
        'Leia as marcas na pré-visualização: estimam onde caem as quebras de página.'
      ],
      tips: [
        'As marcas são uma estimativa: a paginação final depende da exportação. Os formatos sem páginas fixas, como o EPUB, não as têm.'
      ]
    },
    structure: {
      title: 'A estrutura do projeto',
      summary:
        'A estrutura à esquerda contém páginas e pastas por ordem de leitura. As pastas agrupam páginas; as páginas contêm o texto.',
      steps: [
        'Escolha {ui.newNode}, indique se é uma página ou uma pasta, dê-lhe um título e escolha onde fica.',
        'Uma nova página pode começar vazia, a partir de um modelo (capítulo, notas, cena) ou como cópia de outra página ({ui.newNodeContentSourceDuplicate}).',
        'Arraste páginas e pastas para as reordenar ou para as mover para outra pasta.',
        'Use {ui.binderMoveInto} e {ui.binderMoveOut} para mudar de pasta sem arrastar, e {ui.deleteNode} para eliminar após confirmação.'
      ],
      tips: [
        'Eliminar uma pasta elimina também as páginas que contém. O Pecie mostra quantas são antes da confirmação.'
      ]
    },
    structureKeyboard: {
      title: 'A estrutura com o teclado',
      summary: 'Tudo na estrutura funciona sem rato.',
      steps: [
        'As setas para cima e para baixo passam de um elemento para outro; Home e End vão para o primeiro e o último.',
        'A seta para a direita abre uma pasta; a seta para a esquerda fecha-a ou sobe para a pasta superior.',
        'Enter abre no editor a página selecionada.',
        'Alt com as setas move o elemento: para cima, para baixo, para a pasta acima ou para fora da sua pasta. Delete elimina-o após confirmação.'
      ],
      tips: []
    },
    pageDetails: {
      title: 'Detalhes da página',
      summary:
        'Cada página pode ter um estado, etiquetas, um breve resumo e uma opção de exportação.',
      steps: [
        'Abra {ui.pageDetailsTitle} no painel de contexto.',
        'Escolha o estado: Rascunho, Em curso, Para rever ou Final.',
        'Acrescente {ui.pageDetailsTags} separadas por vírgulas e escreva um {ui.pageDetailsSummary}.',
        'Desmarque {ui.pageDetailsIncludeInExport} nas páginas que devem ficar fora do documento final.'
      ],
      tips: ['O esquema, o quadro de cortiça e a pesquisa usam estes detalhes.']
    },
    writingHub: {
      title: 'Centro de escrita e notas',
      summary:
        'O centro de escrita reúne notas, rascunhos, fontes e anexos. Apoiam o trabalho e não são exportados.',
      steps: [
        'Abra a pasta do centro de escrita na estrutura e acrescente notas como qualquer outra página.',
        'Para usar uma nota numa página, arraste-a da estrutura para o editor: o texto é inserido onde a largar.',
        'Guarde ficheiros e documentos no projeto com {ui.importAttachment}.'
      ],
      tips: []
    },
    outliner: {
      title: 'Esquema',
      summary:
        'Uma tabela de todas as páginas com estado, etiquetas, última alteração e opção de exportação.',
      steps: [
        'Escolha {ui.workspaceViewOutliner} entre as vistas.',
        'Veja o projeto num relance e identifique as páginas que precisam de trabalho.',
        'Escolha um título para selecionar a página; escolha-o de novo para a abrir no editor.'
      ],
      tips: []
    },
    corkboard: {
      title: 'Quadro de cortiça',
      summary: 'Cada página como um cartão com o seu resumo, como fichas afixadas num quadro.',
      steps: [
        'Escolha {ui.workspaceViewCorkboard} entre as vistas.',
        'Leia os resumos para verificar o fio da obra.',
        'Escolha um cartão para selecionar a página; escolha-o de novo para a abrir.'
      ],
      tips: ['Um cartão sem resumo remete para os detalhes da página, onde é possível escrever um.']
    },
    scrivenings: {
      title: 'Texto contínuo',
      summary: 'Leia e edite várias páginas seguidas, como um só texto.',
      steps: [
        'Escolha {ui.workspaceViewScrivenings} entre as vistas.',
        'Escolha as páginas: {ui.scriveningsSelectAll}, {ui.scriveningsUseBinderSelection} ou marque-as uma a uma.',
        'Edite qualquer página diretamente: cada uma é guardada no seu próprio ficheiro, sozinha ou com Ctrl+S.',
        'Escolha {ui.scriveningsOpenInEditor} para continuar numa página com todas as ferramentas do editor.'
      ],
      tips: []
    },
    search: {
      title: 'Pesquisa, filtros e pesquisas guardadas',
      summary:
        'A pesquisa encontra palavras em títulos, páginas, notas, nomes de anexos e no texto dos documentos de referência.',
      steps: [
        'Escolha {ui.globalSearchTitle} no painel da estrutura e escreva o que procura.',
        'Restrinja os resultados com os {ui.searchFiltersLegend}: etiqueta, estado, tipo, data de alteração ou alterações depois de um marco.',
        'Escolha {ui.savedSearchSave} para manter uma pesquisa usada com frequência; fica guardada no projeto.'
      ],
      tips: ['Escolha um resultado para abrir a página ou o documento onde foi encontrado.']
    },
    researchView: {
      title: 'A vista Investigação',
      summary:
        'Um espaço para notas de investigação e PDF, ligados ao manuscrito mas fora das exportações.',
      steps: [
        'Escolha {ui.workspaceViewResearch} entre as vistas.',
        'Crie uma nota com {ui.researchCreateNoteAction} e escolha o tipo: ideia, metodológica, descartada ou orientação.',
        'Acrescente PDF com {ui.researchImportPdfAction} e leia-os ao lado das notas.',
        'Ligue uma nota a um PDF ou a uma página e indique como: apoia, contradiz ou amplia.'
      ],
      tips: ['As ligações a páginas aparecem no painel de contexto dessa página.']
    },
    referenceDocuments: {
      title: 'Documentos de referência',
      summary:
        'Guarde no projeto PDF, livros eletrónicos, folhas de cálculo, apresentações e documentos de texto, e leia-os ao lado da página.',
      steps: [
        'No painel de contexto, escolha {ui.importAttachment} ou largue lá os ficheiros.',
        'Escolha um documento: abre ao lado do editor. Os PDF têm navegação por páginas e zoom, os livros eletrónicos capítulos e as folhas de cálculo folhas.',
        'Escolha {ui.referenceOpenExternal} para os formatos que o Pecie não consegue mostrar.'
      ],
      tips: [
        'Cada ficheiro pode ter até 500 MB. A pesquisa encontra também palavras dentro destes documentos.'
      ]
    },
    citations: {
      title: 'Citações e bibliografia',
      summary:
        'Cite as fontes com chaves de um ficheiro de bibliografia; as exportações transformam-nas em citações e bibliografia no estilo escolhido.',
      steps: [
        'Guarde as fontes no projeto, em citations/references.bib (BibTeX) ou num ficheiro CSL JSON.',
        'Escolha {ui.markdownCitation} na barra de formatação, ou escreva @: o Pecie sugere as chaves correspondentes.',
        'No painel de contexto, {ui.citationProfilesTitle} define o estilo de citação do projeto e lista os problemas a resolver antes da exportação.'
      ],
      tips: ['O título da bibliografia segue o idioma do projeto.']
    },
    timeline: {
      title: 'Cronologia e marcos',
      summary:
        'A cronologia lista as versões do projeto: pontos de restauro registados ao guardar manualmente, marcos com o nome que lhes é dado e restauros.',
      steps: [
        'Escolha {ui.workspaceViewTimeline} entre as vistas.',
        'Escolha {ui.timelineCreateMilestone}, dê-lhe um nome claro e, se quiser, uma nota: por exemplo «Rascunho enviado à orientadora».',
        'Se um evento aparecer como incoerente, escolha {ui.timelineRepair}.'
      ],
      tips: ['Um marco precisa de pelo menos uma alteração desde o anterior.']
    },
    compareRestore: {
      title: 'Comparar e restaurar versões',
      summary:
        'Compare uma página com uma versão anterior e recupere a página inteira ou só um excerto.',
      steps: [
        'Escolha {ui.comparePreviousVersion}, a partir da cronologia ou do painel de contexto.',
        'Leia as diferenças entre a versão anterior e a atual.',
        'Escolha {ui.restoreThisVersion} para recuperar a página inteira, ou selecione um excerto e escolha {ui.restoreSelectedText}.'
      ],
      tips: ['Restaurar nunca apaga o histórico: a versão atual fica na cronologia.']
    },
    expertTools: {
      title: 'Ferramentas avançadas',
      summary:
        'Para utilizadores avançados: o histórico técnico do projeto, marcadores nas versões, uma reposição guiada de todo o projeto e os registos da aplicação.',
      steps: [
        'Ative o {ui.expertModeTitle} em {ui.settings}.',
        'No projeto, abra {ui.moreActions} e escolha {ui.expertToolsTitle}.',
        'Use os separadores {ui.expertTabHistory}, {ui.expertTabTags}, {ui.expertTabReset} e {ui.expertTabLogs}.'
      ],
      tips: [
        'A reposição guiada mostra cada ficheiro que muda e pede que se escreva o título do projeto. O trabalho ainda não registado é primeiro guardado num ponto de restauro.'
      ]
    },
    export: {
      title: 'Exportação',
      summary:
        'O Pecie exporta para PDF, DOCX, ODT, RTF, EPUB, LaTeX, JATS XML, TEI XML, Markdown e texto simples.',
      steps: [
        'Escolha {ui.export} no cabeçalho.',
        'Escolha o {ui.format} e o {ui.scope}: {ui.currentDocument} ou {ui.wholeProject}.',
        'Verifique o {ui.exportProfile} e o {ui.outputPath}, que o Pecie propõe a partir do título.',
        'Escolha {ui.startExport}.'
      ],
      tips: [
        'As páginas que os detalhes excluem da exportação ficam de fora.',
        'Se faltar alguma coisa, a mensagem diz o quê e como resolver.'
      ]
    },
    exportPreview: {
      title: 'Pré-visualizar antes de exportar',
      summary: 'Veja o resultado antes de o ficheiro ser escrito.',
      steps: [
        'Na janela de exportação, ative {ui.exportPreviewBeforeSave}.',
        'Inicie a exportação: primeiro abre a pré-visualização, página a página.',
        'Escolha {ui.exportPreviewConfirm} para escrever o ficheiro, ou {ui.exportPreviewModify} para voltar e mudar alguma coisa.'
      ],
      tips: [
        'A escolha fica memorizada para cada perfil de exportação. O modo de pré-visualização mais leve desativa a pré-visualização completa.'
      ]
    },
    exportComponents: {
      title: 'Componentes de exportação',
      summary:
        'Os motores que produzem os ficheiros vêm incluídos no Pecie. Alguns perfis opcionais precisam de componentes adicionais instalados no computador.',
      steps: [
        'Abra {ui.settings} e escolha {ui.exportRuntimeSettingsTitle}.',
        'Veja que componentes estão incluídos e quais faltam.',
        'Depois de instalar um componente, escolha {ui.exportRuntimeRefresh}.'
      ],
      tips: ['O Pecie nunca descarrega nada em segundo plano.']
    },
    share: {
      title: 'Partilhar um projeto em segurança',
      summary:
        'Crie um pacote do projeto para entregar a outra pessoa e importe os pacotes recebidos.',
      steps: [
        'Escolha {ui.shareTitle} no cabeçalho.',
        'Escolha o que incluir: só a versão atual, ou também a informação da cronologia, o histórico completo ou marcos escolhidos.',
        'Escolha {ui.sharePreviewAction} para ver o que entra e o que fica de fora, e depois {ui.shareCreateAction}.',
        'Para abrir um pacote, escolha {ui.shareImportAction}, o ficheiro .pe-share e o modo de importação.'
      ],
      tips: [
        'Um pacote com histórico pode tornar recuperável texto apagado no passado. A revisão de privacidade avisa antes de o criar.'
      ]
    },
    settingsGeneral: {
      title: 'Espaço de trabalho, autor e idioma',
      summary:
        'As {ui.settings} reúnem as preferências. Abrem-se a partir do ecrã inicial ou, dentro de um projeto, em {ui.moreActions}.',
      steps: [
        'Mude a {ui.workspaceLabel} onde os novos projetos são criados.',
        'Atualize o perfil de autor.',
        'Escolha o {ui.uiLanguage}: italiano, inglês, alemão, espanhol, francês, neerlandês, polaco ou português.',
        'Escolha {ui.save} para manter as alterações ou {ui.cancel} para as descartar.'
      ],
      tips: []
    },
    appearance: {
      title: 'Tema, zoom e tipo de letra',
      summary: 'Ajuste o aspeto do Pecie: claro ou escuro, tamanho e tipo de letra.',
      steps: [
        'Escolha o {ui.theme}: claro, escuro ou igual ao do sistema.',
        'Escolha o {ui.uiZoom} para aumentar ou reduzir tudo.',
        'Escolha o {ui.fontPreference}; os tipos de letra pensados para a legibilidade estão agrupados.'
      ],
      tips: [
        'As alterações veem-se de imediato durante a escolha; {ui.cancel} repõe o aspeto anterior.'
      ]
    },
    previewModes: {
      title: 'Modos de pré-visualização',
      summary: 'Escolha quanto trabalho faz a pré-visualização, conforme o computador.',
      steps: [
        'Abra {ui.settings} e escolha {ui.previewSettingsTitle}.',
        'Escolha um {ui.previewModeLabel}: o mais leve para computadores antigos, o completo para as pré-visualizações mais fiéis.'
      ],
      tips: [
        'O modo mais leve mantém as marcas de fim de página, mas desativa algumas pré-visualizações, incluindo a pré-visualização completa da exportação.'
      ]
    },
    privacyData: {
      title: 'Dados e privacidade',
      summary: 'Veja o que o Pecie guarda no computador e limpe o que não é necessário.',
      steps: [
        'Abra {ui.settings} e escolha {ui.privacyDashboardTitle}.',
        'Leia a lista: cada elemento indica se pode conter dados sensíveis e se pode ser eliminado.',
        'Execute uma limpeza, por exemplo dos registos ou da cache. O Pecie pede confirmação antes.',
        'Antes de desinstalar o Pecie, {ui.prepareUninstall} remove as definições, o perfil de autor e os registos.'
      ],
      tips: ['As limpezas nunca tocam no texto dos projetos.']
    },
    plugins: {
      title: 'Plugins',
      summary:
        'Os plugins acrescentam funções ao Pecie. Funcionam isolados e só recebem as permissões que declaram.',
      steps: [
        'Abra {ui.settings} e escolha {ui.pluginManagerTitle}.',
        'Escolha {ui.pluginPackInstall} e abra um ficheiro .pe-plugin. Antes de o instalar, o Pecie mostra quem o fez, o que pode alterar e quando funciona.',
        'Leia as permissões de cada plugin e depois ative-o ou desative-o.'
      ],
      tips: [
        'Um plugin com um problema aparece na lista com o motivo e não é carregado.',
        'Depois de uma atualização, a versão anterior é mantida: um botão restaura-a.',
        'Se os ficheiros de um plugin instalado mudarem, o Pecie deixa de o executar até o instalar de novo.'
      ]
    },
    aiAssistants: {
      title: 'Assistentes de IA',
      summary:
        'Um assistente como o Claude ou o Codex pode trabalhar num projeto através do MCP, se quiser. Tudo está desligado até ativar um projeto.',
      steps: [
        'Abra {ui.settings} e escolha {ui.assistantsTitle}.',
        'Ao lado do projeto, escolha {ui.assistantsRead} ou {ui.assistantsWrite}.',
        'Em {ui.assistantsConnect}, escolha o seu assistente e copie o texto. Para o Claude Code execute-o num terminal; para os outros acrescente-o ao ficheiro de configuração deles e reinicie-os.',
        'Pergunte ao assistente algo sobre o projeto, por exemplo que páginas ainda faltam rever.'
      ],
      tips: [
        'Tudo acontece neste computador: o Pecie não abre ligações. É o assistente que inicia o servidor do Pecie, mesmo com o Pecie fechado. O que ele lê é enviado à empresa que o gere.',
        'Com {ui.assistantsWrite} pode acrescentar páginas, alterar o seu texto e os seus detalhes, criar marcos e exportar com os perfis do projeto. Não pode eliminar nem mover nada, nem substituir um ficheiro exportado.',
        'A {ui.timelineTitle} guarda uma versão anterior à primeira alteração e outra depois de cada alteração a um texto, para poder comparar e voltar atrás.',
        'Se alterar a página que está a escrever, o seu texto fica; a versão dele está na {ui.timelineTitle}.',
        'Escolha {ui.assistantsOff} e o assistente perde o acesso de imediato.'
      ]
    },
    templatePacks: {
      title: 'Pacotes de modelos',
      summary:
        'Os pacotes de modelos trazem perfis de exportação prontos, com os modelos e os estilos que usam. Chegam como ficheiros .pe-template.',
      steps: [
        'Abra {ui.settings} e escolha {ui.templatePacksTitle}.',
        'Escolha {ui.templatePacksInstall} e selecione o ficheiro .pe-template. O Pecie verifica cada ficheiro do pacote antes de o instalar.',
        'Se o pacote trouxer estruturas de projeto, encontra-as entre os cartões de {ui.template} ao criar um projeto. O novo projeto já tem os perfis e os estilos de texto do pacote.',
        'Com um projeto aberto, escolha {ui.templatePacksAddToProject}: os perfis do pacote são copiados para o projeto e aparecem em {ui.export}.',
        'Se o pacote trouxer estilos de texto, coloque o cursor num parágrafo ou selecione algumas palavras e escolha um estilo em {ui.markdownStyle}, na barra de formatação. {ui.markdownStyleNone} retira-o. Os estilos também chegam às exportações para Word, LibreOffice, PDF, web e livro eletrónico.',
        'Depois de uma atualização, o botão com o número da versão anterior repõe-na; {ui.templatePacksRemove} retira o pacote do Pecie.',
        'Para verificar de quem vem um pacote, escolha {ui.publisherKeysAdd} em {ui.publisherKeysTitle}, selecione o ficheiro da chave recebido do editor e compare o código apresentado com o do editor.',
        'Se uma organização gere este computador, as suas regras aparecem aqui: que pacotes e plugins são permitidos e que editores são de confiança para todos.'
      ],
      tips: [
        'Um pacote pode trazer a página, os cabeçalhos e os estilos dos ficheiros PDF, DOCX e ODT, e também um modelo para o texto simples.',
        'Um pacote também pode paginar o PDF página a página: capa, índice, cabeçalhos, aberturas de capítulo e códigos QR, preenchidos com os dados do projeto.',
        'Um pacote com ficheiros em falta, alterados ou inseguros é recusado, e o que já está instalado fica como estava.'
      ]
    },
    expertMode: {
      title: 'Modo perito',
      summary:
        'O modo perito desbloqueia as ferramentas avançadas. Começa desativado e pode ser desativado de novo a qualquer momento.',
      steps: [
        'Abra {ui.settings} e escolha {ui.expertModeTitle}.',
        'Escolha {ui.expertModeToggle} e guarde.'
      ],
      tips: [
        'Cada ferramenta mostra o seu nível de risco, e as ações sensíveis pedem sempre confirmação.'
      ]
    },
    helpAndSupport: {
      title: 'Ajuda, comunicar problemas e apoio',
      summary:
        'Este guia, as visitas guiadas, a comunicação de problemas e o projeto por trás do Pecie.',
      steps: [
        'Abra o {ui.guideCenterTitle} a qualquer momento: contém este manual, as visitas guiadas, o guia de Markdown e os atalhos.',
        'Para comunicar um problema, abra {ui.settings} e escolha {ui.sendBugReport}: abre-se o programa de correio com o registo em anexo quando possível.',
        '{ui.info} mostra a versão do Pecie.'
      ],
      tips: [
        'O Pecie é gratuito. Uma vez por mês, um breve convite pergunta se quer apoiá-lo; pode sempre fechá-lo.'
      ]
    }
  },
  markdown: {
    intro: [
      'As páginas do Pecie são texto simples escrito em Markdown: algumas marcas como # ou ** indicam o que é um título, o que fica a negrito, o que é uma lista. As marcas podem ser escritas à mão ou pela barra de formatação.',
      'Cada exemplo mostra à esquerda o que se escreve e à direita o resultado. Selecione um exemplo para o copiar.'
    ],
    sections: [
      {
        title: 'Sintaxe básica',
        intro:
          'Estas marcas funcionam em todo o lado: na pré-visualização e em todos os formatos de exportação.',
        items: [
          {
            title: 'Títulos',
            description:
              'De um a seis # seguidos de um espaço. Os títulos formam a estrutura da página e o índice das exportações.',
            snippet: '# Título do capítulo\n## Secção\n### Subsecção'
          },
          {
            title: 'Parágrafos e quebras de linha',
            description:
              'Deixe uma linha em branco entre parágrafos. Uma quebra de linha simples fica no mesmo parágrafo.',
            snippet: 'Primeiro parágrafo, numa linha.\n\nSegundo parágrafo,\nque continua aqui.'
          },
          {
            title: 'Negrito e itálico',
            description:
              'Dois asteriscos para o negrito, um sublinhado ou um asterisco para o itálico. Podem ser combinados.',
            snippet: '**texto a negrito**\n_texto em itálico_\n**_negrito e itálico_**'
          },
          {
            title: 'Listas',
            description:
              'Um hífen e um espaço iniciam um ponto de lista; um número e um ponto, uma lista numerada. Avance quatro espaços para encaixar.',
            snippet:
              '- Primeiro ponto\n- Segundo ponto\n    - Pormenor\n\n1. Primeiro passo\n2. Segundo passo'
          },
          {
            title: 'Citações',
            description: 'Comece a linha com > para destacar um excerto como citação.',
            snippet: '> Escrever é reescrever.'
          },
          {
            title: 'Ligações',
            description:
              'As palavras a mostrar entre parênteses retos, o endereço entre parênteses curvos.',
            snippet: '[Sítio do projeto](https://example.com)\n<https://example.com>'
          },
          {
            title: 'Imagens',
            description:
              'Como uma ligação com ! à frente. As palavras entre parênteses retos descrevem a imagem a quem não a consegue ver. A barra de formatação copia a imagem para o projeto automaticamente.',
            snippet: '![Capa da primeira edição](assets/images/cover.png)',
            rendered: false
          },
          {
            title: 'Separador',
            description:
              'Três hífenes numa linha própria traçam uma linha entre duas partes do texto.',
            snippet: 'Fim da primeira parte.\n\n---\n\nInício da segunda parte.'
          }
        ]
      },
      {
        title: 'Sintaxe alargada',
        intro:
          'Muito usada e suportada pelas exportações do Pecie. Algumas marcas dependem do formato final: verifique a pré-visualização da exportação.',
        items: [
          {
            title: 'Notas de rodapé',
            description:
              'Uma chamada no texto e a nota mais abaixo, depois de uma linha em branco. As exportações numeram as notas automaticamente.',
            snippet: 'Como mostra o arquivo[^1].\n\n[^1]: Arquivo municipal, pasta 12.'
          },
          {
            title: 'Tabelas',
            description:
              'Células separadas por | e uma linha de hífenes por baixo do cabeçalho. Os dois pontos definem o alinhamento. A barra de formatação constrói a tabela automaticamente.',
            snippet:
              '| Capítulo | Palavras | Estado |\n| :--- | ---: | :---: |\n| Um | 3200 | Final |\n| Dois | 1850 | Rascunho |'
          },
          {
            title: 'Listas de verificação',
            description:
              'Uma lista com [ ] ou [x] no início de cada elemento. Útil para revisões e tarefas.',
            snippet: '- [x] Rascunho terminado\n- [ ] Verificar as citações\n- [ ] Ler em voz alta'
          },
          {
            title: 'Riscado, realçado e sublinhado',
            description:
              'Dois tis riscam o texto, dois sinais de igual realçam-no. O sublinhado não tem marca Markdown: o Pecie escreve-o como <u>.',
            snippet: '~~texto retirado~~\n==texto realçado==\n<u>texto sublinhado</u>',
            rendered: false
          },
          {
            title: 'Expoente e índice',
            description:
              'Entre acentos circunflexos para o expoente, entre tis simples para o índice.',
            snippet: 'E = mc^2^\nH~2~O',
            rendered: false
          },
          {
            title: 'Código',
            description:
              'Acentos graves para um pequeno excerto de código numa frase; três acentos graves em linhas próprias para um bloco. Acrescente a linguagem depois dos de abertura.',
            snippet: 'Execute primeiro `npm install`.\n\n```json\n{ "title": "O meu livro" }\n```'
          },
          {
            title: 'Mostrar uma marca tal como é',
            description:
              'Coloque uma barra invertida antes de uma marca para a mostrar em vez de formatar com ela.',
            snippet: '\\*sem itálico\\*\n\\# não é um título'
          }
        ]
      },
      {
        title: 'Só no Pecie',
        intro:
          'Marcas que o Pecie acrescenta ao Markdown para ligações, citações, tipos de letra e desenhos.',
        items: [
          {
            title: 'Ligações entre páginas',
            description:
              'O título de outra página do projeto entre parênteses retos duplos. Depois de uma | é possível escrever outras palavras a mostrar.',
            snippet: 'Ver [[Capítulo 2]] e [[Notas sobre as fontes|as minhas notas]].',
            rendered: false
          },
          {
            title: 'Citações bibliográficas',
            description:
              '@ seguido da chave de uma fonte da bibliografia, entre parênteses retos. As exportações escrevem a citação no estilo escolhido.',
            snippet: 'É bem sabido [@smith2020, p. 12].',
            rendered: false
          },
          {
            title: 'Tipo de letra de um excerto',
            description:
              'A barra de formatação escreve esta marca quando se escolhe um tipo de letra para as palavras selecionadas. As exportações em PDF mantêm o tipo de letra.',
            snippet: '[outra voz]{.font-lora}'
          },
          {
            title: 'Diagramas',
            description:
              'Um bloco de código marcado como mermaid torna-se um diagrama na pré-visualização e nas exportações. A barra de formatação insere um exemplo pronto.',
            snippet: '```mermaid\nflowchart LR\n  Ideia --> Rascunho --> Revisão\n```',
            rendered: false
          }
        ]
      }
    ],
    notes: [
      'Títulos, listas, ligações, citações, notas de rodapé, tabelas e blocos de código aparecem corretamente em todos os formatos de exportação.',
      'O realçado, o expoente, o índice e as listas de verificação dependem do formato: verifique a pré-visualização antes da exportação final.'
    ]
  },
  shortcuts: {
    note: 'No macOS, use Cmd onde esta lista indica Ctrl.',
    editingTitle: 'Escrita e formatação',
    structureTitle: 'Estrutura e navegação',
    labels: {
      save: 'Guardar e registar um ponto de restauro',
      heading: 'Título',
      bold: 'Negrito',
      italic: 'Itálico',
      underline: 'Sublinhado',
      strikethrough: 'Riscado',
      bullets: 'Lista com marcas',
      numbered: 'Lista numerada',
      checklist: 'Lista de verificação',
      quote: 'Citação',
      link: 'Ligação',
      image: 'Inserir imagem',
      citation: 'Citação bibliográfica',
      footnote: 'Nota de rodapé',
      inlineCode: 'Código no texto',
      codeBlock: 'Bloco de código',
      highlight: 'Realçado',
      superscript: 'Expoente',
      subscript: 'Índice',
      table: 'Inserir tabela',
      structureMove: 'Elemento anterior ou seguinte da estrutura',
      structureFirstLast: 'Primeiro ou último elemento',
      structureOpenClose: 'Abrir ou fechar uma pasta',
      structureOpenPage: 'Abrir a página selecionada',
      structureReorder: 'Mover o elemento selecionado',
      structureDelete: 'Eliminar o elemento selecionado',
      leaveFocus: 'Sair do modo foco, fechar uma janela'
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
