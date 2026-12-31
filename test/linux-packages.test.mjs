import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { buildRpm } from '../scripts/build-rpm.mjs'
import { finalizeDeb } from '../scripts/finalize-deb.mjs'
import { dependsProblems, requiresProblems } from '../scripts/lib/linux-package-rules.mjs'
import { DEBIAN, debianDepends, older, requirementsOf } from '../scripts/lib/linux-libraries.mjs'
import { paths, readJson, repoRoot } from '../scripts/lib/release-meta.mjs'
import { APP_ID, desktopEntry, ICON_SIZES, iconFile, metainfo } from '../scripts/linux-files.mjs'

const run = (command, args, options = {}) => execFileSync(command, args, { encoding: 'utf8', stdio: 'pipe', ...options })
const has = (command) => {
  try {
    run('which', [command])
    return true
  } catch {
    return false
  }
}
process.env.PECIE_SKIP_LINTIAN = '1'

test('ogni libreria diventa il pacchetto Debian che la porta, con i nomi nuovi e quelli di prima', () => {
  assert.deepEqual(
    debianDepends({ libraries: new Map([['libgtk-3.so.0', 'pecie'], ['libc.so.6', 'pecie'], ['libasound.so.2', 'pecie'], ['libgbm.so.1', 'pecie']]), glibc: '2.28' }),
    ['libc6 (>= 2.28)', 'libasound2t64 | libasound2', 'libgbm1', 'libgtk-3-0t64 | libgtk-3-0']
  )
  assert.throws(() => debianDepends({ libraries: new Map([['libmai.so.1', 'pandoc']]), glibc: '0' }), /pandoc needs libmai\.so\.1/)
  assert.ok(older('2.4', '2.38') && !older('2.38', '2.38'))
})

test('le librerie portate dal pacchetto non sono richieste al sistema', (t) => {
  if (!has('objdump')) return t.skip('objdump non disponibile')
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'pecie-libs-'))
  try {
    fs.copyFileSync('/bin/sh', path.join(folder, 'program'))
    fs.writeFileSync(path.join(folder, 'notes.txt'), 'x')
    const alone = requirementsOf(folder)
    assert.ok(alone.libraries.has('libc.so.6') && older('2', alone.glibc))
    fs.writeFileSync(path.join(folder, 'libc.so.6'), '')
    assert.equal(requirementsOf(folder).libraries.has('libc.so.6'), false)
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }
})

test('scheda per i centri software e voce di menu superano i controlli delle distribuzioni', (t) => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'pecie-card-'))
  try {
    const card = path.join(folder, `${APP_ID}.metainfo.xml`)
    fs.writeFileSync(card, metainfo())
    fs.writeFileSync(path.join(folder, 'pecie.desktop'), desktopEntry())
    assert.match(metainfo(), new RegExp(`<release version="${readJson(paths.desktopPackage).version}" date="\\d{4}-\\d\\d-\\d\\d"/>`))
    if (!has('appstreamcli') || !has('desktop-file-validate')) return t.skip('appstreamcli o desktop-file-validate non disponibili')
    run('appstreamcli', ['validate', '--no-net', card])
    assert.equal(run('desktop-file-validate', [path.join(folder, 'pecie.desktop')]), '')
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }
})

test('le icone sono nelle misure standard', () => {
  for (const size of ICON_SIZES) {
    const header = fs.readFileSync(iconFile(size))
    assert.deepEqual([header.readUInt32BE(16), header.readUInt32BE(20)], [size, size])
  }
})

test('deb e rpm dichiarano le librerie e portano licenza, scheda e icone', async (t) => {
  for (const tool of ['alien', 'rpmbuild', 'rpm', 'objdump', 'fakeroot']) if (!has(tool)) return t.skip(`${tool} non disponibile`)
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'pecie-norme-'))
  const tree = path.join(folder, 'tree')
  const deb = path.join(folder, 'pecie.deb')
  try {
    fs.mkdirSync(path.join(tree, 'DEBIAN'), { recursive: true })
    fs.mkdirSync(path.join(tree, 'usr/lib/pecie'), { recursive: true })
    fs.mkdirSync(path.join(tree, 'usr/share/pixmaps'), { recursive: true })
    fs.copyFileSync('/bin/sh', path.join(tree, 'usr/lib/pecie/pecie'))
    fs.writeFileSync(path.join(tree, 'usr/share/pixmaps/pecie.png'), 'x')
    fs.writeFileSync(
      path.join(tree, 'DEBIAN/control'),
      'Package: pecie\nVersion: 0.0.1\nArchitecture: amd64\nMaintainer: x <x@example.org>\nDepends: libgtk-3-0, kde-cli-tools | gvfs-bin\nRecommends: pulseaudio | libasound2\nSuggests: libgnome-keyring0\nDescription: x\n'
    )
    run('dpkg-deb', ['--root-owner-group', '-b', tree, deb])
    await finalizeDeb(deb)
    const depends = run('dpkg-deb', ['-f', deb, 'Depends']).trim()
    assert.match(depends, /^libc6 \(>= 2\.\d+\), .*libnotify4, xdg-utils$/)
    assert.doesNotMatch(run('dpkg-deb', ['-f', deb]), /Recommends|Suggests|kde-cli-tools/)
    const inside = path.join(folder, 'inside')
    run('dpkg-deb', ['-x', deb, inside])
    assert.match(fs.readFileSync(path.join(inside, 'usr/share/doc/pecie/copyright'), 'utf8'), /License: AGPL-3\n[\s\S]*END OF TERMS AND CONDITIONS/)
    assert.equal(fs.existsSync(path.join(inside, 'usr/share/pixmaps')), false)

    const rpm = await buildRpm(deb)
    const query = (...args) => run('rpm', ['--dbpath', path.join(folder, 'rpmdb'), '-qp', ...args, rpm])
    const files = query('-l').split('\n')
    for (const file of [
      '/usr/share/licenses/pecie/LICENSE',
      `/usr/share/metainfo/${APP_ID}.metainfo.xml`,
      '/usr/share/applications/pecie.desktop',
      '/usr/share/icons/hicolor/256x256/apps/pecie.png'
    ]) assert.ok(files.includes(file), file)
    assert.ok(!files.some((file) => file.includes('lintian') || file.endsWith('/copyright')))
    assert.equal(query('--licensefiles').trim(), '/usr/share/licenses/pecie/LICENSE')
    assert.match(query('--requires'), /libc\.so\.6/)
    assert.equal(query('--qf', '%{FILEDIGESTALGO}'), '8')
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }
})

test('ogni nome della tabella è una libreria e un pacchetto', () => {
  for (const [library, packages] of Object.entries(DEBIAN)) {
    assert.match(library, /\.so(\.\d+)*$/)
    assert.ok(packages.length > 0 && packages.every((name) => /^[a-z0-9][a-z0-9.+-]+$/.test(name)))
  }
})

test('le norme trovano una libreria non dichiarata e una glibc troppo bassa', () => {
  const needs = { libraries: new Map([['libgbm.so.1', 'pecie'], ['libasound.so.2', 'pecie'], ['libc.so.6', 'pecie'], ['ld-linux-x86-64.so.2', 'pecie']]), glibc: '2.38' }
  assert.deepEqual(dependsProblems('libc6 (>= 2.38), libasound2t64 | libasound2, libgbm1', needs), [])
  assert.deepEqual(dependsProblems('libc6 (>= 2.4), libasound2t64', needs), [
    'Depends misses libgbm1 (libgbm.so.1, for pecie)',
    'Depends misses libasound2 (libasound.so.2, for pecie)',
    'the programs need glibc 2.38, Depends says 2.4'
  ])
  assert.deepEqual(requiresProblems('libgbm.so.1()(64bit)\nlibc.so.6()(64bit)\n', needs), ['Requires misses libasound.so.2()(64bit) (for pecie)'])
})

test('electron-builder accetta la configurazione di Windows e quella dell’AppImage', async () => {
  const fromBuilder = createRequire(createRequire(import.meta.url).resolve('electron-builder/package.json'))
  const { validateConfiguration } = fromBuilder('app-builder-lib/out/util/config/config')
  const { DebugLogger } = fromBuilder('builder-util')
  for (const file of ['electron-builder.win.json', 'electron-builder.linux.json']) {
    await validateConfiguration(readJson(path.join(repoRoot, 'apps/desktop', file)), new DebugLogger(false))
  }
})
