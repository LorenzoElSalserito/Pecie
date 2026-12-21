import type { ExportProfile, ProjectMetadata } from '@pecie/schemas'

/**
 * Project fields a profile's own template or reference document can use. The names carry a prefix
 * because plain `date` and `subtitle` would show up in Pandoc's default title block. Profiles without
 * a template or theme do not get them: Pandoc copies unknown metadata into DOCX and ODT properties.
 */
export function templateMetadata(
  project: Pick<ProjectMetadata, 'subtitle' | 'institution' | 'documentKind' | 'defaultLanguage'>,
  profile: Pick<ExportProfile, 'template' | 'theme'>,
  now: Date
): Record<string, string> {
  if (!profile.template && !profile.theme) {
    return {}
  }

  const fields = {
    'pecie-subtitle': project.subtitle?.trim(),
    'pecie-date': longDate(now, project.defaultLanguage),
    'pecie-institution': project.institution?.name.trim(),
    'pecie-document-kind': project.documentKind === 'blank' ? undefined : project.documentKind
  }
  return Object.fromEntries(Object.entries(fields).filter((entry): entry is [string, string] => Boolean(entry[1])))
}

/** The date as the documents print it: long, in the language of the project. */
export function longDate(date: Date, language: string): string {
  try {
    return new Intl.DateTimeFormat(language, { dateStyle: 'long' }).format(date)
  } catch {
    // The project language is free text: one that Intl rejects gets the ISO form.
    return new Intl.DateTimeFormat('sv-SE').format(date)
  }
}
