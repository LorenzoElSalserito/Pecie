/**
 * Builds the AppImage from the app folder the .deb was made from, so the three Linux packages carry
 * the same files. Like the RPM, it does not build the app: run `make:linux:deb` first.
 */

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { paths, readJson, repoRoot } from './lib/release-meta.mjs'
import { installLinuxFiles } from './linux-files.mjs'

const desktop = path.dirname(paths.desktopPackage)
const app = path.join(repoRoot, 'build/desktop/forge/pecie-linux-x64')
const { version } = readJson(paths.desktopPackage)

if (!fs.existsSync(path.join(app, 'resources/app.asar'))) throw new Error(`build-appimage: no app in ${app}; run "npm run make:linux:deb" first`)

// Only here for the AppImage, which takes the whole folder.
const extra = path.join(app, 'usr')
try {
  installLinuxFiles(extra)
  const { status, error } = spawnSync(
    process.execPath,
    [
      path.join(repoRoot, 'node_modules/electron-builder/cli.js'),
      '--config', 'electron-builder.linux.json',
      '--prepackaged', app,
      '--linux', 'AppImage',
      '--publish', 'never'
    ],
    { cwd: desktop, stdio: 'inherit' }
  )
  if (error || status !== 0) throw error ?? new Error(`build-appimage: electron-builder ended with ${status}`)
} finally {
  fs.rmSync(extra, { recursive: true, force: true })
}
console.log(`Built AppImage: build/desktop/appimage/pecie-${version}-x86_64.AppImage`)
