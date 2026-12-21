import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'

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
