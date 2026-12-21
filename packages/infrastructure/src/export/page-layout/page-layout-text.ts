import type { AuthorRole, ProjectMetadata, SupportedLocale } from '@pecie/schemas'

type Labels = {
  roles: Record<AuthorRole, string>
  documentKinds: Record<Exclude<ProjectMetadata['documentKind'], 'blank'>, string>
}

/** Names printed on the page for fields the project stores as codes, in the language of the project. */
const labels: Record<SupportedLocale, Labels> = {
  'it-IT': {
    roles: { student: 'Studente', researcher: 'Ricercatore', writer: 'Scrittore', editor: 'Editor', author: 'Autore' },
    documentKinds: {
      thesis: 'Tesi',
      paper: 'Articolo scientifico',
      book: 'Libro',
      manual: 'Manuale',
      journal: 'Giornale',
      article: 'Articolo',
      videoScript: 'Copione video',
      screenplay: 'Sceneggiatura'
    }
  },
  'en-US': {
    roles: { student: 'Student', researcher: 'Researcher', writer: 'Writer', editor: 'Editor', author: 'Author' },
    documentKinds: {
      thesis: 'Thesis',
      paper: 'Paper',
      book: 'Book',
      manual: 'Manual',
      journal: 'Journal',
      article: 'Article',
      videoScript: 'Video Script',
      screenplay: 'Screenplay'
    }
  },
  'de-DE': {
    roles: { student: 'Student', researcher: 'Forscher', writer: 'Autor', editor: 'Redakteur', author: 'Autor' },
    documentKinds: {
      thesis: 'Abschlussarbeit',
      paper: 'Paper',
      book: 'Buch',
      manual: 'Handbuch',
      journal: 'Zeitung',
      article: 'Artikel',
      videoScript: 'Videoskript',
      screenplay: 'Drehbuch'
    }
  },
  'es-ES': {
    roles: { student: 'Estudiante', researcher: 'Investigador', writer: 'Escritor', editor: 'Editor', author: 'Autor' },
    documentKinds: {
      thesis: 'Tesis',
      paper: 'Artículo',
      book: 'Libro',
      manual: 'Manual',
      journal: 'Periódico',
      article: 'Artículo',
      videoScript: 'Guion de vídeo',
      screenplay: 'Guion cinematográfico'
    }
  },
  'fr-FR': {
    roles: { student: 'Étudiant', researcher: 'Chercheur', writer: 'Auteur', editor: 'Éditeur', author: 'Auteur' },
    documentKinds: {
      thesis: 'Thèse',
      paper: 'Article',
      book: 'Livre',
      manual: 'Manuel',
      journal: 'Journal',
      article: 'Article',
      videoScript: 'Script vidéo',
      screenplay: 'Scénario'
    }
  },
  'nl-NL': {
    roles: { student: 'Student', researcher: 'Onderzoeker', writer: 'Schrijver', editor: 'Redacteur', author: 'Auteur' },
    documentKinds: {
      thesis: 'Scriptie',
      paper: 'Paper',
      book: 'Boek',
      manual: 'Handleiding',
      journal: 'Tijdschrift',
      article: 'Artikel',
      videoScript: 'Videoscript',
      screenplay: 'Scenario'
    }
  },
  'pl-PL': {
    roles: { student: 'Student', researcher: 'Badacz', writer: 'Pisarz', editor: 'Redaktor', author: 'Autor' },
    documentKinds: {
      thesis: 'Praca dyplomowa',
      paper: 'Artykuł naukowy',
      book: 'Książka',
      manual: 'Podręcznik',
      journal: 'Czasopismo',
      article: 'Artykuł',
      videoScript: 'Scenariusz wideo',
      screenplay: 'Scenariusz filmowy'
    }
  },
  'pt-PT': {
    roles: { student: 'Estudante', researcher: 'Investigador', writer: 'Escritor', editor: 'Editor', author: 'Autor' },
    documentKinds: {
      thesis: 'Tese',
      paper: 'Artigo científico',
      book: 'Livro',
      manual: 'Manual',
      journal: 'Jornal',
      article: 'Artigo',
      videoScript: 'Guião de vídeo',
      screenplay: 'Guião'
    }
  }
}

/** The locale Pecie has for a project language, which is free text; English when there is none. */
export function closestLocale(language: string): SupportedLocale {
  const base = language.toLowerCase().split('-')[0]
  return (Object.keys(labels) as SupportedLocale[]).find((locale) => locale.toLowerCase().startsWith(`${base}-`)) ?? 'en-US'
}

export const pageLayoutLabels = (language: string): Labels => labels[closestLocale(language)]
