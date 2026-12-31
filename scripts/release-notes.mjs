// The text of a release page: the CHANGELOG section of that version, so the page lists what changed.
// Usage: node scripts/release-notes.mjs <version> [output file]; without an output file it prints the text.
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export function releaseNotes(markdown, version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`"${version}" is not a version such as 1.2.3`)
  const heading = `## [${version}]`
  const start = markdown.split('\n').findIndex((line) => line.startsWith(`${heading} `) || line === heading)
  if (start === -1) throw new Error(`CHANGELOG.md has no section for ${version}`)
  const lines = markdown.split('\n').slice(start + 1)
  const end = lines.findIndex((line) => line.startsWith('## '))
  const body = (end === -1 ? lines : lines.slice(0, end)).join('\n').trim()
  if (!/^[-*]\s+\S/m.test(body)) throw new Error(`the CHANGELOG section for ${version} lists no changes`)
  return `${body}\n`
}

async function main() {
  const [version, output] = process.argv.slice(2)
  if (!version) throw new Error('usage: node scripts/release-notes.mjs <version> [output file]')
  const notes = releaseNotes(await readFile(path.join(repoRoot, 'CHANGELOG.md'), 'utf8'), version)
  if (output) await writeFile(output, notes)
  else process.stdout.write(notes)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`[release-notes] ${error instanceof Error ? error.message : error}`)
    process.exitCode = 1
  })
}
