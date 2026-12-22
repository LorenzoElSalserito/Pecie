import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { externalDylibReferences } from '../scripts/lib/export-runtime-integrity.mjs'
import { readJson, paths } from '../scripts/lib/release-meta.mjs'
import { releaseScript } from '../scripts/dist-desktop.mjs'
import {
  appLayout,
  checkedEnvironment,
  expectedInstaller,
  findDiskImage,
  nsisInstallArguments
} from '../scripts/certify-windows-macos-artifacts.mjs'

test('the Windows and macOS release commands certify the artifacts they build', () => {
  const scripts = readJson(paths.desktopPackage).scripts
  for (const platform of ['win32', 'darwin']) {
    assert.match(scripts[releaseScript(platform)], / && node \.\.\/\.\.\/scripts\/certify-windows-macos-artifacts\.mjs$/)
  }
})

test('certification expects the installer of the current version', () => {
  assert.equal(expectedInstaller('1.2.3', '/build'), path.join('/build', 'windows', 'pecie-1.2.3-Setup.exe'))
})

test('certification finds exactly one disk image', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'pecie-dmg-test-'))
  try {
    await assert.rejects(findDiskImage(root), /no disk image/)
    await mkdir(path.join(root, 'forge/make/zip/darwin/arm64'), { recursive: true })
    await writeFile(path.join(root, 'forge/make/zip/darwin/arm64/pecie.zip'), '')
    await writeFile(path.join(root, 'forge/make/pecie.dmg'), '')
    assert.equal(await findDiskImage(root), path.join(root, 'forge/make/pecie.dmg'))
    await mkdir(path.join(root, 'forge/make/old'), { recursive: true })
    await writeFile(path.join(root, 'forge/make/old/pecie.dmg'), '')
    await assert.rejects(findDiskImage(root), /more than one disk image/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('the silent install puts the quoted install folder last', () => {
  const args = nsisInstallArguments('C:\\Temp\\Pecie relocated\\pecie')
  assert.equal(args[0], '/S')
  assert.ok(args.includes('/currentuser'))
  assert.equal(args.at(-1), '/D="C:\\Temp\\Pecie relocated\\pecie"')
})

test('checked processes see no host PATH in any spelling', () => {
  const base = { Path: 'C:\\Windows', PATH: '/usr/bin', PythonPath: 'x', NODE_OPTIONS: '--inspect', SystemRoot: 'C:\\Windows', HOME: '/home/a' }
  const windows = checkedEnvironment(base, 'win32', { HOME: 'C:\\home' })
  assert.deepEqual(Object.keys(windows).filter((key) => key.toUpperCase() === 'PATH'), ['PATH'])
  assert.equal(windows.PATH, 'C:\\nonexistent')
  assert.equal(windows.SystemRoot, 'C:\\Windows')
  assert.equal(windows.HOME, 'C:\\home')
  assert.ok(!('PythonPath' in windows) && !('NODE_OPTIONS' in windows))
  assert.equal(checkedEnvironment(base, 'darwin').PATH, '/nonexistent')
})

test('the app layout points to the executable and resources of each system', () => {
  assert.deepEqual(appLayout('win32', 'C:\\pecie'), {
    executable: path.join('C:\\pecie', 'pecie.exe'),
    resources: path.join('C:\\pecie', 'resources')
  })
  assert.deepEqual(appLayout('darwin', '/x/pecie.app'), {
    executable: path.join('/x/pecie.app', 'Contents/MacOS/pecie'),
    resources: path.join('/x/pecie.app', 'Contents/Resources')
  })
})

test('a macOS sidecar may load only bundled and system libraries', () => {
  const otool = [
    '/bundle/_internal/libpango-1.0.0.dylib:',
    '\t@rpath/libpango-1.0.0.dylib (compatibility version 5601.0.0, current version 5601.0.0)',
    '\t@rpath/libglib-2.0.0.dylib (compatibility version 8401.0.0, current version 8401.0.0)',
    '\t/usr/lib/libSystem.B.dylib (compatibility version 1.0.0, current version 1345.100.2)',
    '\t/System/Library/Frameworks/CoreText.framework/Versions/A/CoreText (compatibility version 1.0.0, current version 1.0.0)',
    '\t/opt/homebrew/opt/fribidi/lib/libfribidi.0.dylib (compatibility version 5.0.0, current version 5.0.0)'
  ].join('\n')
  assert.deepEqual(externalDylibReferences(otool, '@rpath/libpango-1.0.0.dylib'), ['/opt/homebrew/opt/fribidi/lib/libfribidi.0.dylib'])
  const ownName = '/opt/homebrew/lib/libx.dylib'
  assert.deepEqual(externalDylibReferences(`/b/libx.dylib:\n\t${ownName} (compatibility version 1.0.0, current version 1.0.0)`, ownName), [])
})

test('every desktop release target gets a pinned WeasyPrint sidecar', async () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const { version, targets } = JSON.parse(await readFile(path.join(root, 'apps/desktop/export-runtime.config.json'), 'utf8')).weasyprint
  assert.match(version, /^\d+\.\d+(\.\d+)?$/)
  for (const target of ['linux-x64', 'darwin-arm64', 'darwin-x64']) {
    assert.equal(targets[target].builder, 'pyinstaller', target)
    assert.equal(targets[target].vendorBinaryRelativePath, `${target}/weasyprint/bin/weasyprint`)
  }
  const windows = targets['win32-x64']
  assert.equal(windows.builder, 'release-asset')
  assert.ok(windows.releaseBaseUrl.endsWith(`/v${version}`), 'the Windows executable comes from the pinned release')
  assert.match(windows.sha256, /^[0-9a-f]{64}$/)
  assert.equal(windows.vendorBinaryRelativePath, 'win32-x64/weasyprint/weasyprint.exe')
})
