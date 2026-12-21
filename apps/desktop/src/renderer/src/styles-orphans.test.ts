import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

const repoRoot = path.resolve(process.cwd(), '../..')
const stylesRoot = path.join(repoRoot, 'apps/desktop/src/renderer/src/styles')
const sourceRoots = [path.join(repoRoot, 'apps/desktop/src/renderer/src'), path.join(repoRoot, 'packages/ui/src'), path.join(repoRoot, 'packages/domain/src')]

async function walk(directory: string, accept: (name: string) => boolean): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'asset' || entry.name === 'styles') continue
      files.push(...(await walk(fullPath, accept)))
    } else if (accept(entry.name)) files.push(fullPath)
  }
  return files
}

/**
 * Modifier classes whose suffix comes from state at runtime (`toast--${tone}`, `pecie-btn--${size}`),
 * so the full class never appears literally in the source. Each entry must match a template literal
 * in a component; a prefix that covers no such class is dead weight and hides orphan selectors.
 */
const DYNAMIC_PREFIXES = [
  'citation-library-diagnostic__severity--',
  'binder-tree__item--drop-',
  'editor-layout--',
  'pecie-btn--',
  'pecie-icon--',
  'reference-pane__body--',
  'scrivenings-sheet__state--',
  'expert-changes__item--',
  'expert-history__dot--',
  'expert-logs__entry--',
  'resize-handle--',
  'save-indicator--',
  'setup-step--',
  'status-pill--',
  'toast--'
]

describe('stylesheet selectors are backed by markup', () => {
  it('reports every class selector that no component or primitive renders', async () => {
    const cssFiles = await walk(stylesRoot, (name) => name.endsWith('.css') && name !== 'fonts.css')
    const sourceFiles = (await Promise.all(sourceRoots.map((root) => walk(root, (name) => /\.(tsx?|json)$/.test(name) && !/\.test\./.test(name))))).flat()
    const sources = (await Promise.all(sourceFiles.map((file) => readFile(file, 'utf8')))).join('\n')
    const declared = new Set<string>()
    for (const file of cssFiles) {
      const css = (await readFile(file, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '')
      for (const match of css.matchAll(/\.([a-zA-Z_][\w-]*)/g)) declared.add(match[1])
    }
    const notLiteral = [...declared].filter((className) => !sources.includes(className))
    const orphans = notLiteral.filter((className) => !DYNAMIC_PREFIXES.some((prefix) => className.startsWith(prefix)))
    expect(orphans.sort(), `orphan selectors: ${orphans.sort().join(', ')}`).toEqual([])
    const idlePrefixes = DYNAMIC_PREFIXES.filter((prefix) => !notLiteral.some((className) => className.startsWith(prefix)))
    expect(idlePrefixes, `dynamic prefixes that cover no generated class: ${idlePrefixes.join(', ')}`).toEqual([])
  })
})
