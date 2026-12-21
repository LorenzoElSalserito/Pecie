import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

const repoRoot = path.resolve(__dirname, '../../..')
// Every workspace's `src`, read from disk so adding or removing a package keeps the guard in step.
const sourceRoots = ['apps', 'packages'].flatMap((group) =>
  readdirSync(path.join(repoRoot, group), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(path.join(repoRoot, group, entry.name, 'src')))
    .map((entry) => `${group}/${entry.name}/src`)
)

function listFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : listFiles(full)
    return [full]
  })
}

describe('source layout', () => {
  // Vite resolves extensionless imports trying `.js` before `.ts`: a compiled copy next to a
  // source file silently replaces it in the bundle and in unit tests, while `tsc` keeps checking
  // the `.ts`. Compiled output must never live beside the sources.
  it('has no compiled JavaScript shadowing a TypeScript source', () => {
    const shadows = sourceRoots.flatMap((root) => {
      const files = new Set(listFiles(path.join(repoRoot, root)))
      return [...files]
        .filter((file) => /\.(m?js)$/.test(file))
        .filter((file) => {
          const base = file.replace(/\.m?js$/, '')
          return files.has(`${base}.ts`) || files.has(`${base}.tsx`)
        })
        .map((file) => path.relative(repoRoot, file))
    })
    expect(shadows).toEqual([])
  })
})
