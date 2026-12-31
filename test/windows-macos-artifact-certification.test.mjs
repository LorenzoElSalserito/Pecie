import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { externalDylibReferences } from '../scripts/lib/export-runtime-integrity.mjs'
import { readJson, paths } from '../scripts/lib/release-meta.mjs'
import { releaseScript } from '../scripts/dist-desktop.mjs'
import {
  appLayout,
  checkedEnvironment,
  expectedDiskImage,
  expectedInstaller,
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

test('the disk image is named for the version and the processor type', () => {
  assert.equal(expectedDiskImage('1.2.3', 'arm64', '/build'), path.join('/build', 'forge/make', 'pecie-1.2.3-arm64.dmg'))
  const require = createRequire(import.meta.url)
  const { makers } = require('../apps/desktop/forge.config.cjs')
  const dmg = makers.find((maker) => maker.name === '@electron-forge/maker-dmg')
  assert.equal(dmg.config.name, undefined, 'a fixed name would drop the version and the processor type from the file name')
})

test('the silent install puts the install folder last, without quotes', () => {
  const args = nsisInstallArguments('C:\\Temp\\Pecie relocated\\pecie')
  assert.equal(args[0], '/S')
  assert.ok(args.includes('/currentuser'))
  assert.equal(args.at(-1), '/D=C:\\Temp\\Pecie relocated\\pecie')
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
