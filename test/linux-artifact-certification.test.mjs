import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'

import { readJson, paths } from '../scripts/lib/release-meta.mjs'
import { expectedArtifacts, permissionFlag, sandboxArgs } from '../scripts/certify-linux-artifacts.mjs'

test('the Linux release command certifies the artifacts it builds', () => {
  const release = readJson(paths.desktopPackage).scripts['make:linux:release']
  assert.match(release, /make:linux:appimage && node \.\.\/\.\.\/scripts\/certify-linux-artifacts\.mjs$/)
})

test('certification expects the full Linux set for the current version', () => {
  const artifacts = expectedArtifacts('1.2.3', '/build')
  assert.deepEqual(
    artifacts.map((artifact) => [artifact.kind, artifact.file]),
    [
      ['deb', path.join('/build', 'forge/make/deb/x64/pecie_1.2.3_amd64.deb')],
      ['rpm', path.join('/build', 'forge/make/deb/x64/pecie-1.2.3-1.x86_64.rpm')],
      ['appimage', path.join('/build', 'appimage/pecie-1.2.3-x86_64.AppImage')]
    ]
  )
})

test('the permission flag follows the Node version of the shipped runtime', () => {
  assert.equal(permissionFlag('20.9.0'), '--experimental-permission')
  assert.equal(permissionFlag('22.12.0'), '--experimental-permission')
  assert.equal(permissionFlag('22.13.0'), '--permission')
  assert.equal(permissionFlag('24.0.0'), '--permission')
})

test('the sandbox relocates the app, isolates the network and disables PATH', () => {
  const args = sandboxArgs({
    appRoot: '/work/root/usr/lib/pecie',
    homeDirectory: '/work/home',
    hostDirectories: [{ path: '/lib', symlinkTarget: 'usr/lib' }, { path: '/sbin' }]
  })
  const joined = args.join(' ')
  assert.ok(args.includes('--unshare-all'))
  assert.ok(args.includes('--clearenv'))
  assert.match(joined, /--ro-bind \/work\/root\/usr\/lib\/pecie \/opt\/pecie-relocated/)
  assert.match(joined, /--setenv PATH \/nonexistent/)
  assert.match(joined, /--symlink usr\/lib \/lib/)
  assert.match(joined, /--ro-bind \/sbin \/sbin/)
  assert.ok(!joined.includes('--share-net'))
})
