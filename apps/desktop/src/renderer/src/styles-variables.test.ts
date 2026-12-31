import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

import { globalThemeStyles } from '@pecie/ui/src/theme/theme.css'
import { describe, expect, it } from 'vitest'

const repoRoot = path.resolve(process.cwd(), '../..')
const stylesRoot = path.join(repoRoot, 'apps/desktop/src/renderer/src/styles')
const themeProvider = path.join(repoRoot, 'packages/ui/src/theme/theme-provider.tsx')

async function listCssFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...(await listCssFiles(fullPath)))
    else if (entry.name.endsWith('.css')) files.push(fullPath)
  }
  return files
}

describe('stylesheet theme variables', () => {
  // An undefined custom property makes the whole declaration invalid at computed time: a focus
  // outline drawn with one silently disappears. Every `--pecie-*` the stylesheets read must be
  // emitted by the theme, or set by the ThemeProvider at runtime.
  it('reads only theme variables that exist', async () => {
    const providerSource = await readFile(themeProvider, 'utf8')
    const defined = new Set([
      ...[...globalThemeStyles.matchAll(/(--pecie-[\w-]+)\s*:/g)].map((match) => match[1]),
      ...[...providerSource.matchAll(/setProperty\('(--pecie-[\w-]+)'/g)].map((match) => match[1])
    ])
    const missing: string[] = []
    for (const file of await listCssFiles(stylesRoot)) {
      const source = (await readFile(file, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '')
      for (const match of source.matchAll(/var\((--pecie-[\w-]+)/g)) {
        if (!defined.has(match[1])) missing.push(`${path.relative(stylesRoot, file)}: ${match[1]}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('reads no variable of another name that nothing sets', async () => {
    const sources = await Promise.all((await listCssFiles(stylesRoot)).map(async (file) => [file, await readFile(file, 'utf8')]))
    const components = path.join(stylesRoot, '../components')
    const code = await Promise.all((await readdir(components, { recursive: true })).filter((name) => /\.tsx?$/.test(name))
      .map((name) => readFile(path.join(components, name), 'utf8')))
    const defined = new Set([...sources.map(([, source]) => source), ...code]
      .flatMap((source) => [...source.matchAll(/(?<!var\()(--[\w-]+)['"]?\s*[:,]/g)].map((match) => match[1])))
    const missing = sources.flatMap(([file, source]) => [...source.matchAll(/var\((--(?!pecie-)[\w-]+)\s*\)/g)]
      .filter((match) => !defined.has(match[1])).map((match) => `${path.relative(stylesRoot, file)}: ${match[1]}`))
    expect(missing).toEqual([])
  })
})
