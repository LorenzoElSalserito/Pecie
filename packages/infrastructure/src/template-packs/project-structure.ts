import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import {
  closestLanguage,
  createWritingHubNodes,
  fillTemplateLine,
  projectTemplateText,
  getProjectTemplates,
  slugify,
  type ProjectTemplateDefinition
} from '@pecie/domain'
import {
  validatePackStarters,
  type BinderStarter,
  type BinderStarterNode,
  type TemplatePackManifest
} from '@pecie/pack-contract'
import type { BinderNode, TemplatePackStructure } from '@pecie/schemas'

/** The project structures of an installed pack; none when any of them is no longer valid. */
export async function readPackStructures(folder: string, manifest: TemplatePackManifest): Promise<BinderStarter[]> {
  const starters = manifest.assets.filter((asset) => asset.kind === 'binder-starter')
  if (starters.length === 0) return []
  const files = new Map<string, Uint8Array>()
  for (const asset of manifest.assets) {
    if (asset.kind !== 'binder-starter' && asset.kind !== 'export-profile') continue
    try {
      files.set(asset.path, await readFile(join(folder, asset.path)))
    } catch {
      return []
    }
  }
  if (validatePackStarters(manifest, files).length > 0) return []
  return starters.map(({ path }) => JSON.parse(new TextDecoder().decode(files.get(path))) as BinderStarter)
}

/** The same structures, one entry each with all its languages. */
export function summarizeStructures(starters: BinderStarter[]): TemplatePackStructure[] {
  const structures = new Map<string, TemplatePackStructure>()
  for (const { id, documentKind, language, name, description } of starters) {
    const structure = structures.get(id) ?? { id, documentKind, texts: [] }
    structure.texts.push({ language, name, description: description ?? '' })
    structures.set(id, structure)
  }
  return [...structures.values()]
}

/** The structure with this id, in the project's language when the pack has it. */
export function chooseStarter(starters: BinderStarter[], id: string, language: string): BinderStarter | undefined {
  const translations = starters.filter((starter) => starter.id === id)
  const chosen = closestLanguage(translations.map((starter) => starter.language), language)
  return translations.find((starter) => starter.language === chosen)
}

/**
 * Turns a structure into the definition of a new project. The files, ids and places for notes are Pecie's own, so
 * nothing in a pack decides where a file is written.
 */
export function projectTemplateFromStarter(starter: BinderStarter, language: string): ProjectTemplateDefinition {
  const nodes: BinderNode[] = []
  const initialDocuments: NonNullable<ProjectTemplateDefinition['initialDocuments']> = {}

  const add = (node: BinderStarterNode): string => {
    const number = String(nodes.length + 1).padStart(3, '0')
    const id = `page-${number}`
    if (node.type === 'folder') {
      const folder: BinderNode = { id, type: 'folder', title: node.title, children: [] }
      nodes.push(folder)
      folder.children = (node.children ?? []).map(add)
      return id
    }
    nodes.push({
      id,
      type: 'document',
      title: node.title,
      path: `docs/chapters/${[number, slugify(node.title)].filter(Boolean).join('-')}.md`,
      documentId: `doc-${number}`
    })
    const { body = `# ${node.title}\n`, includeInExport = true } = node
    initialDocuments[id] = {
      template: 'blank',
      includeInExport,
      body: ({ projectTitle, authorProfile }) =>
        fillTemplateLine(body, {
          title: projectTitle,
          author: authorProfile.name,
          department: authorProfile.department,
          institution: authorProfile.institutionName
        })
    }
    return id
  }

  const children = starter.nodes.map(add)
  return {
    exportProfile: starter.exportProfile ?? getProjectTemplates(language)[starter.documentKind].exportProfile,
    documentKind: starter.documentKind,
    binder: {
      rootId: 'root',
      nodes: [
        { id: 'root', type: 'folder', title: starter.name, children: [...children, 'structure-hub'] },
        ...nodes,
        ...createWritingHubNodes('structure', projectTemplateText(language))
      ]
    },
    initialDocuments
  }
}
