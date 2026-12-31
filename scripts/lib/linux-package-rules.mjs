/**
 * What Debian, Ubuntu, Fedora and Red Hat ask of a finished package, read from the package itself:
 * every library declared, the menu entry, the software centre card and the icons in their places, the
 * whole licence, digests a recent rpm accepts, an AppImage that does not need FUSE 2.
 */

import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

import { APP_ID, DESKTOP_FILE, ICON_SIZES } from '../linux-files.mjs'
import { DEBIAN, older, requirementsOf } from './linux-libraries.mjs'

const execFileAsync = promisify(execFile)
const run = async (command, args) => (await execFileAsync(command, args, { maxBuffer: 1 << 26 })).stdout

/** Debian packages missing from `Depends`, and a declared glibc that is too old. */
export function dependsProblems(depends, { libraries, glibc }) {
  const declared = depends.split(/\s*[,|]\s*/).map((item) => item.replace(/\s*\(.*$/, '').trim())
  const problems = []
  for (const [library, program] of libraries) {
    for (const name of DEBIAN[library] ?? [`a package with ${library}`]) {
      if (!declared.includes(name)) problems.push(`Depends misses ${name} (${library}, for ${program})`)
    }
  }
  const libc = /\blibc6 \(>= ([\d.]+)\)/.exec(depends)?.[1] ?? '0'
  if (older(libc, glibc)) problems.push(`the programs need glibc ${glibc}, Depends says ${libc}`)
  return problems
}

/** Libraries missing from `Requires`. The loader is part of glibc. */
export function requiresProblems(requires, { libraries }) {
  const declared = requires.split('\n').map((line) => line.trim())
  return [...libraries]
    .filter(([library]) => !library.startsWith('ld-linux') && !declared.includes(`${library}()(64bit)`))
    .map(([library, program]) => `Requires misses ${library}()(64bit) (for ${program})`)
}

/**
 * @param {object} artifact
 * @param {'deb' | 'rpm' | 'appimage'} artifact.kind
 * @param {string} artifact.file the package
 * @param {string} artifact.root the package unpacked
 * @param {string} artifact.appRoot the folder of the program in `root`
 * @param {string} artifact.version
 */
export async function packageProblems({ kind, file, root, appRoot, version }) {
  const problems = []
  const attempt = (work) => work().catch((error) => problems.push((error.stdout || error.stderr || error.message).trim()))
  const base = kind === 'appimage' ? appRoot : root
  const at = (name) => path.join(base, name)
  const mustHave = (name) => existsSync(at(name)) || (problems.push(`${name} is missing`), false)

  const menu = kind === 'appimage' ? DESKTOP_FILE : `usr/share/applications/${DESKTOP_FILE}`
  if (mustHave(menu)) {
    await attempt(() => run('desktop-file-validate', [at(menu)]))
    const entry = readFileSync(at(menu), 'utf8')
    for (const line of ['Name=Pecie', 'Icon=pecie', 'StartupWMClass=pecie']) if (!entry.includes(`\n${line}\n`)) problems.push(`the menu entry has no ${line}`)
  }
  const card = `usr/share/metainfo/${APP_ID}.metainfo.xml`
  if (mustHave(card)) {
    await attempt(() => run('appstreamcli', ['validate', '--no-net', at(card)]))
    if (!readFileSync(at(card), 'utf8').includes(`<release version="${version}"`)) problems.push(`the software centre card does not list ${version}`)
  }
  for (const size of ICON_SIZES) {
    const icon = `usr/share/icons/hicolor/${size}x${size}/apps/pecie.png`
    if (mustHave(icon) && readFileSync(at(icon)).readUInt32BE(16) !== size) problems.push(`${icon} is not ${size} pixels wide`)
  }

  const needs = requirementsOf(appRoot)
  if (kind === 'deb') {
    problems.push(...dependsProblems(await run('dpkg-deb', ['-f', file, 'Depends']), needs))
    if (!readFileSync(at('usr/share/doc/pecie/copyright'), 'utf8').includes('END OF TERMS AND CONDITIONS')) problems.push('copyright has no licence text')
  } else if (kind === 'rpm') {
    const database = await mkdtemp(path.join(tmpdir(), 'pecie-rpmdb-'))
    try {
      const query = (...args) => run('rpm', ['--dbpath', database, '-qp', ...args, file])
      problems.push(...requiresProblems(await query('--requires'), needs))
      if ((await query('--qf', '%{FILEDIGESTALGO}')) !== '8') problems.push('the digests of the files are not SHA-256')
      if ((await query('--licensefiles')).trim() === '') problems.push('the licence is not marked as one')
    } finally {
      await rm(database, { recursive: true, force: true })
    }
  } else if (/NEEDED/.test(await run('objdump', ['-p', file]))) {
    problems.push('opening it needs a library of the system (FUSE 2)')
  }
  if (kind !== 'appimage') {
    const helper = (await run(kind === 'deb' ? 'dpkg-deb' : 'rpm', kind === 'deb' ? ['-c', file] : ['--dbpath', '/nonexistent', '-qplv', file]).catch(() => ''))
      .split('\n')
      .find((line) => line.trimEnd().endsWith('/usr/lib/pecie/chrome-sandbox'))
    if (!helper?.startsWith('-rwsr-xr-x')) problems.push("Chromium's sandbox helper has lost its permissions")
  }
  return problems
}
