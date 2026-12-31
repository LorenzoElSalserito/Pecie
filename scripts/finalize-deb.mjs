import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { assertNoSymlinks, assertNoUnresolvedSharedObjects } from './lib/export-runtime-integrity.mjs'
import { debianDepends, requirementsOf } from './lib/linux-libraries.mjs'
import { buildDebianChangelog, maintainer, packageName, paths, readJson } from './lib/release-meta.mjs'
import { DESKTOP_FILE, desktopEntry, HOMEPAGE, installLinuxFiles } from './linux-files.mjs'

const scriptPath = fileURLToPath(import.meta.url)
const repoRoot = path.resolve(path.dirname(scriptPath), '..')

function run(command, args, options = {}) {
  return execFileSync(command, args, { encoding: 'utf8', stdio: 'pipe', ...options })
}
function hasCommand(command) {
  return (process.env.PATH || '').split(path.delimiter).some((directory) => {
    try { fs.accessSync(path.join(directory, command), fs.constants.X_OK); return true } catch { return false }
  })
}

export async function finalizeDeb(debPath) {
  const absoluteDeb = path.resolve(debPath)
  if (!fs.existsSync(absoluteDeb)) throw new Error(`finalize-deb: package not found at ${absoluteDeb}`)
  if (!process.env.FAKEROOTKEY) {
    if (!hasCommand('fakeroot')) throw new Error('finalize-deb: fakeroot obbligatorio ma non disponibile')
    run('fakeroot', [process.execPath, scriptPath, '--internal', absoluteDeb], { stdio: 'inherit' })
    return absoluteDeb
  }
  // Large Electron payloads can exceed a small /tmp tmpfs. Stage beside the artifact,
  // where the build filesystem already proved it has enough capacity.
  const workDir = fs.mkdtempSync(path.join(path.dirname(absoluteDeb), '.pecie-deb-'))
  try {
    run('dpkg-deb', ['-R', absoluteDeb, workDir])
    // Repository placeholders are not runtime resources.
    fs.rmSync(path.join(workDir, 'usr/lib/pecie/resources/export-runtime/.gitkeep'), { force: true })
    await assertPackagedRuntimeIsSelfContained(workDir)
    const version = readJson(paths.desktopPackage).version
    installDocumentation(workDir, version)
    installDesktopAssets(workDir)
    refreshInstalledSize(workDir)
    normalizeControl(workDir, version)
    normalizePermissions(workDir)
    refreshMd5sums(workDir)
    verifyTree(workDir, version)
    const release = readJson(paths.releaseHistory).releases.find((item) => item.version === version)
    const epoch = String(Math.floor(new Date(release.date).getTime() / 1000))
    setTreeTimestamp(workDir, Number(epoch))
    run('dpkg-deb', ['-Zgzip', '--build', workDir, absoluteDeb], { env: { ...process.env, SOURCE_DATE_EPOCH: epoch } })
    if (process.env.PECIE_SKIP_LINTIAN !== '1' && hasCommand('lintian')) {
      const lintianTemp = fs.mkdtempSync(path.join(path.dirname(absoluteDeb), '.lintian-'))
      try { run('lintian', [absoluteDeb], { stdio: 'inherit', env: { ...process.env, TMPDIR: lintianTemp } }) } catch { /* informativo */ }
      finally { fs.rmSync(lintianTemp, { recursive: true, force: true }) }
    }
  } finally { fs.rmSync(workDir, { recursive: true, force: true }) }
  return absoluteDeb
}

function installDocumentation(rootDir, version) {
  const docDir = path.join(rootDir, 'usr/share/doc', packageName)
  fs.mkdirSync(docDir, { recursive: true })
  for (const stale of ['LICENSE', 'LICENSE.txt', 'changelog.gz', 'changelog.Debian.gz']) fs.rmSync(path.join(docDir, stale), { force: true })
  fs.writeFileSync(path.join(docDir, 'copyright'), buildCopyright())
  fs.copyFileSync(path.join(repoRoot, 'README.md'), path.join(docDir, 'README.md'))
  const history = readJson(paths.releaseHistory)
  if (!history.releases.some((release) => release.version === version)) throw new Error(`finalize-deb: release-history.json non contiene ${version}`)
  const changelog = buildDebianChangelog(history.releases)
  const scratch = path.join(os.tmpdir(), `pecie-changelog-${process.pid}`)
  try {
    fs.writeFileSync(scratch, changelog)
    if (hasCommand('dpkg-parsechangelog')) {
      const parsed = run('dpkg-parsechangelog', ['-l', scratch, '-S', 'Version']).trim()
      if (parsed !== version) throw new Error(`changelog Debian punta a ${parsed}, attesa ${version}`)
    }
  } finally { fs.rmSync(scratch, { force: true }) }
  const name = version.includes('-') ? 'changelog.Debian.gz' : 'changelog.gz'
  fs.writeFileSync(path.join(docDir, name), gzipSync(Buffer.from(changelog), { level: 9, mtime: 0 }))
}

function buildCopyright() {
  const { license } = readJson(paths.desktopPackage)
  const text = fs.readFileSync(path.join(repoRoot, 'LICENSE'), 'utf8').trimEnd()
  if (license !== 'AGPL-3.0-only' || !text.includes('GNU AFFERO GENERAL PUBLIC LICENSE')) throw new Error(`finalize-deb: LICENSE and "${license}" do not match`)
  // Debian has no AGPL among its common licences: the package carries the whole text.
  const body = text.split('\n').map((line) => (line.trim() ? ` ${line}` : ' .')).join('\n')
  return `Format: https://www.debian.org/doc/packaging-manuals/copyright-format/1.0/\nUpstream-Name: Pecie\nUpstream-Contact: ${maintainer}\nSource: ${HOMEPAGE}\n\nFiles: *\nCopyright: 2026 ${maintainer}\nLicense: AGPL-3\n${body}\n`
}

const LINTIAN_OVERRIDES = `# Chromium's sandbox helper: it works where the system refuses user namespaces to applications.
pecie: elevated-privileges 4755 root/root [usr/lib/pecie/chrome-sandbox]
# The official Electron build bundles these libraries and is shipped as it is.
pecie: embedded-library * [usr/lib/pecie/*]
pecie: unstripped-binary-or-object [usr/lib/pecie/*]
`

function installDesktopAssets(rootDir) {
  // The maker puts one oversized picture here; menus and docks look for the standard sizes.
  fs.rmSync(path.join(rootDir, 'usr/share/pixmaps'), { recursive: true, force: true })
  installLinuxFiles(path.join(rootDir, 'usr'))
  const menu = path.join(rootDir, 'usr/share/applications')
  fs.mkdirSync(menu, { recursive: true })
  fs.writeFileSync(path.join(menu, DESKTOP_FILE), desktopEntry())
  const overrides = path.join(rootDir, 'usr/share/lintian/overrides')
  fs.mkdirSync(overrides, { recursive: true })
  fs.writeFileSync(path.join(overrides, packageName), LINTIAN_OVERRIDES)
  const autostart = path.join(rootDir, 'etc/xdg/autostart')
  fs.mkdirSync(autostart, { recursive: true })
  fs.writeFileSync(path.join(autostart, `${packageName}.desktop`), `[Desktop Entry]\nType=Application\nName=Pecie\nExec=/usr/bin/pecie %U\nIcon=pecie\nTerminal=false\nHidden=true\nNoDisplay=true\nX-GNOME-Autostart-enabled=false\n`)
  const conffiles = listFiles(path.join(rootDir, 'etc')).map((file) => `/${path.relative(rootDir, file)}`).sort()
  const target = path.join(rootDir, 'DEBIAN/conffiles')
  if (conffiles.length) fs.writeFileSync(target, `${conffiles.join('\n')}\n`); else fs.rmSync(target, { force: true })
}

/** Used through the desktop, not linked: opening links, and the notifications of the system. */
const DESKTOP_SERVICES = ['libnotify4', 'xdg-utils']

/** Every library the programs look for, by the name of its package, and the glibc they were built for. */
function declareDependencies(rootDir) {
  return [...debianDepends(requirementsOf(path.join(rootDir, 'usr/lib', packageName))), ...DESKTOP_SERVICES].join(', ')
}

function normalizeControl(rootDir, version) {
  const file = path.join(rootDir, 'DEBIAN/control'); const raw = fs.readFileSync(file, 'utf8'); const fields = new Map(); let current = ''
  for (const line of raw.split('\n')) {
    const match = /^([^:]+):\s*(.*)$/.exec(line)
    if (match) { current = match[1]; fields.set(current, match[2]) } else if (/^[ \t]/.test(line) && current) fields.set(current, `${fields.get(current)}\n${line}`)
  }
  fields.delete('License'); fields.delete('Vendor')
  fields.set('Package', packageName); fields.set('Version', version); fields.set('Maintainer', maintainer); fields.set('Section', 'misc'); fields.set('Priority', 'optional')
  // The maker lists libraries of old distributions and misses some of the ones in use.
  for (const key of ['Recommends', 'Suggests', 'Enhances']) fields.delete(key)
  fields.set('Depends', declareDependencies(rootDir)); fields.set('Homepage', HOMEPAGE)
  const description = normalizeDescription(fields.get('Description') || 'Pecie editorial writing studio'); fields.delete('Description')
  const order = ['Package', 'Version', 'Architecture', 'Maintainer', 'Installed-Size', 'Depends', 'Pre-Depends', 'Recommends', 'Suggests', 'Enhances', 'Section', 'Priority', 'Homepage']; const lines = []
  for (const key of order) if (fields.has(key)) { lines.push(`${key}: ${fields.get(key)}`); fields.delete(key) }
  for (const [key, value] of fields) lines.push(`${key}: ${value}`)
  lines.push(`Description: ${description}`); fs.writeFileSync(file, `${lines.join('\n')}\n`)
}
function normalizeDescription(value) {
  const sourceLines = value.split('\n')
  let synopsis = sourceLines.shift()?.trim() || 'Editorial writing studio'
  let body = sourceLines.map((line) => line.trim()).filter(Boolean).join(' ')
  if (!body || body === synopsis) body = 'Local-first desktop application for planning, writing and exporting structured long-form projects.'
  if (synopsis.length > 80) {
    body = `${synopsis} ${body}`
    synopsis = 'Editorial writing studio for structured long-form projects'
  }
  const wrapped = ['']
  for (const word of body.split(/\s+/)) {
    const index = wrapped.length - 1
    if (` ${wrapped[index]} ${word}`.length <= 80) wrapped[index] += `${wrapped[index] ? ' ' : ''}${word}`
    else wrapped.push(word)
  }
  return `${synopsis}\n${wrapped.map((line) => ` ${line}`).join('\n')}`
}

function setTreeTimestamp(dir, epoch) {
  const date = new Date(epoch * 1000)
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) setTreeTimestamp(full, epoch)
    if (!entry.isSymbolicLink()) fs.utimesSync(full, date, date)
  }
  fs.utimesSync(dir, date, date)
}

function normalizePermissions(rootDir) {
  const rows = run('find', [rootDir, '-mindepth', '0', '-printf', '%m %y %p\n']).trimEnd().split('\n')
  for (const row of rows) {
    const match = /^(\d+) ([df]) (.*)$/.exec(row); if (!match) continue
    const [, text, type, file] = match; const special = Number.parseInt(text, 8) & 0o7000; let mode
    if (type === 'd') mode = 0o755
    else if (/\.so(?:\.\d+)*$/.test(file)) mode = 0o644
    else if (file.includes(`${path.sep}DEBIAN${path.sep}`)) mode = /\/(preinst|postinst|prerm|postrm|config)$/.test(file) ? 0o755 : 0o644
    else mode = (Number.parseInt(text, 8) & 0o111) ? 0o755 : 0o644
    fs.chmodSync(file, special | mode)
  }
}
function listFiles(dir) {
  if (!fs.existsSync(dir)) return []; const result = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) { const full = path.join(dir, entry.name); if (entry.isDirectory()) result.push(...listFiles(full)); else if (entry.isFile()) result.push(full) }
  return result
}
function refreshMd5sums(rootDir) {
  const controlDir = path.join(rootDir, 'DEBIAN') + path.sep
  const lines = listFiles(rootDir).filter((file) => !file.startsWith(controlDir)).map((file) => `${createHash('md5').update(fs.readFileSync(file)).digest('hex')}  ${path.relative(rootDir, file)}`).sort()
  fs.writeFileSync(path.join(rootDir, 'DEBIAN/md5sums'), `${lines.join('\n')}\n`)
}
function refreshInstalledSize(rootDir) {
  const file = path.join(rootDir, 'DEBIAN/control'); const size = run('du', ['-k', '-s', '--apparent-size', '--exclude=./DEBIAN', '.'], { cwd: rootDir }).trim().split(/\s+/)[0]; let control = fs.readFileSync(file, 'utf8')
  control = /^Installed-Size:/m.test(control) ? control.replace(/^Installed-Size:.*$/m, `Installed-Size: ${size}`) : control.replace(/^Architecture:.*$/m, `$&\nInstalled-Size: ${size}`); fs.writeFileSync(file, control)
}
function verifyTree(rootDir, version) {
  const control = fs.readFileSync(path.join(rootDir, 'DEBIAN/control'), 'utf8')
  for (const expected of [`Version: ${version}`, 'Section: misc', 'Priority: optional']) if (!control.includes(expected)) throw new Error(`finalize-deb: control manca ${expected}`)
  run('md5sum', ['-c', '--quiet', 'DEBIAN/md5sums'], { cwd: rootDir })
  const bad = run('find', [rootDir, '-type', 'd', '!', '-perm', '0755', '-print']).trim(); if (bad) throw new Error(`finalize-deb: directory con permessi errati: ${bad}`)
}
function listDirectories(dir) {
  const result = []; for (const entry of fs.readdirSync(dir, { withFileTypes: true })) if (entry.isDirectory()) { const full = path.join(dir, entry.name); result.push(full, ...listDirectories(full)) }; return result
}
async function assertPackagedRuntimeIsSelfContained(rootDir) {
  const roots = listDirectories(rootDir).filter((dir) => path.basename(dir) === 'bin' && fs.existsSync(path.join(dir, '_internal')) && path.basename(path.dirname(dir)) === 'weasyprint')
  for (const bundleRoot of roots) { await assertNoSymlinks(bundleRoot, 'finalize-deb'); await assertNoUnresolvedSharedObjects(bundleRoot, [path.join(bundleRoot, '_internal'), path.join(bundleRoot, '_internal/pillow.libs')], 'finalize-deb') }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const internal = process.argv[2] === '--internal'; const target = process.argv[internal ? 3 : 2]
  if (!target) { console.error('Usage: node scripts/finalize-deb.mjs <package.deb>'); process.exit(1) }
  const result = await finalizeDeb(target); if (!internal) console.log(`Pacchetto Debian finalizzato: ${result}`)
}
