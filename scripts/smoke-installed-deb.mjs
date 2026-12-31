/**
 * Installs the finished .deb with apt as a person would, starts Pecie with the command of its menu entry
 * and Chromium's sandbox on, removes the package and looks for what is left behind.
 *
 *   xvfb-run -a node scripts/smoke-installed-deb.mjs             # the .deb of the current version
 *   xvfb-run -a node scripts/smoke-installed-deb.mjs <program>   # an app already installed or unpacked
 *
 * Made for a CI machine that is thrown away afterwards: the first form uses sudo.
 */

import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { expectedArtifacts } from './certify-linux-artifacts.mjs'
import { packageName, paths, readJson } from './lib/release-meta.mjs'

const COMMAND = `/usr/bin/${packageName}`
const LEFTOVERS = [COMMAND, `/usr/lib/${packageName}`, `/etc/xdg/autostart/${packageName}.desktop`]
const LONGEST_MS = 90_000
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

/** The session log says so when the window has loaded and read the settings. */
function hasStarted(home) {
  const logs = path.join(home, '.pecie/logs')
  return existsSync(logs) && readdirSync(logs).some((name) => readFileSync(path.join(logs, name), 'utf8').includes('"event":"bootstrap"'))
}

async function checkStart(program) {
  const home = mkdtempSync(path.join(tmpdir(), 'pecie-installed-'))
  let output = ''
  let ended
  const app = spawn(program, [], {
    cwd: home,
    detached: true,
    env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, 'config'), XDG_CACHE_HOME: path.join(home, 'cache') },
    stdio: ['ignore', 'pipe', 'pipe']
  })
  for (const stream of [app.stdout, app.stderr]) stream.on('data', (chunk) => (output = (output + chunk).slice(-4000)))
  const stopped = new Promise((resolve) => {
    app.once('error', (error) => resolve(error.message))
    app.once('exit', (code, signal) => resolve(String(code ?? signal)))
  }).then((how) => (ended = how))
  try {
    const deadline = Date.now() + LONGEST_MS
    while (!hasStarted(home)) {
      if (ended !== undefined) throw new Error(`Pecie ended by itself: ${ended}\n${output}`)
      if (Date.now() > deadline) throw new Error(`no window after ${LONGEST_MS / 1000} s\n${output}`)
      await pause(300)
    }
  } finally {
    if (ended === undefined) {
      process.kill(-app.pid, 'SIGTERM')
      await Promise.race([stopped, pause(10_000)])
      if (ended === undefined) process.kill(-app.pid, 'SIGKILL')
    }
    await pause(500)
    rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
  }
}

async function main(program) {
  if (program) return checkStart(path.resolve(program))
  const sudo = (...args) => execFileSync('sudo', args, { stdio: 'inherit' })
  const { file } = expectedArtifacts(readJson(paths.desktopPackage).version).find(({ kind }) => kind === 'deb')
  sudo('apt-get', 'install', '-y', file)
  try {
    await checkStart(COMMAND)
  } finally {
    sudo('apt-get', 'purge', '-y', packageName)
  }
  const left = LEFTOVERS.filter((entry) => existsSync(entry))
  if (left.length > 0) throw new Error(`removing it leaves: ${left.join(', ')}`)
}

// Only a check that reached the end is a success: Node ends with 0 even while a promise is still waiting.
process.exitCode = 1
main(process.argv[2]).then(
  () => {
    process.exitCode = 0
    console.log('Installed Pecie starts, and leaves nothing behind')
  },
  (error) => console.error(`smoke-installed-deb: ${error.message}`)
)
