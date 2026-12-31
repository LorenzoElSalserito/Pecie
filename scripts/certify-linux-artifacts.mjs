// Certifies the Linux release artifacts (deb, rpm, AppImage) on the files that ship, not on the source tree.
//
// Each artifact is unpacked to a temporary directory, so the app runs from a path it was never built for,
// and checked with the host PATH disabled; when bubblewrap works on the host the checks also run inside a
// sandbox that sees only the system libraries and the unpacked app. Checks per artifact:
//   - package metadata and the version inside app.asar match apps/desktop/package.json
//   - the bundled export runtimes match the checksums in their manifest, resolve every shared object,
//     and convert Markdown to PDF (pandoc + WeasyPrint)
//   - the Electron runtime starts in Node mode, loads the native SQLite module and enforces the Node
//     permission model the plugin host depends on
//   - the app itself starts under a virtual display and its renderer reaches the settings bootstrap
//   - the server for AI assistants answers from the shipped runtime
//   - the package follows the rules of Debian, Ubuntu, Fedora and Red Hat (lib/linux-package-rules.mjs)
//
// Usage: node scripts/certify-linux-artifacts.mjs [--skip-gui]
// Artifacts are unpacked one at a time under TMPDIR and removed right after their checks.

import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { access, lstat, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { copyServerCode, smokeAssistantServer } from './lib/assistant-server-smoke.mjs'
import { assertNoUnresolvedSharedObjects } from './lib/export-runtime-integrity.mjs'
import { packageProblems } from './lib/linux-package-rules.mjs'

const execFileAsync = promisify(execFile)
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const EXECUTABLE = 'pecie'
const SANDBOX_APP_ROOT = '/opt/pecie-relocated'
const SANDBOX_HOME = '/home/pecie-smoke'
const DISABLED_PATH = '/nonexistent'

export function expectedArtifacts(version, buildRoot = path.join(repoRoot, 'build/desktop')) {
  const makeDirectory = path.join(buildRoot, 'forge/make/deb/x64')
  return [
    { kind: 'deb', file: path.join(makeDirectory, `pecie_${version}_amd64.deb`) },
    { kind: 'rpm', file: path.join(makeDirectory, `pecie-${version}-1.x86_64.rpm`) },
    { kind: 'appimage', file: path.join(buildRoot, 'appimage', `pecie-${version}-x86_64.AppImage`) }
  ]
}

/** Node 22.13+ renamed the flag; Electron 29 ships Node 20. */
export function permissionFlag(nodeVersion) {
  const [major, minor] = nodeVersion.split('.').map(Number)
  return major > 22 || (major === 22 && minor >= 13) ? '--permission' : '--experimental-permission'
}

/**
 * bubblewrap arguments for a sandbox that sees the system libraries read-only, the unpacked app at a
 * path it was not built for, a private home, no network and an empty environment with PATH disabled.
 */
export function sandboxArgs({ appRoot, homeDirectory, hostDirectories }) {
  const args = ['--unshare-all', '--die-with-parent', '--new-session', '--ro-bind', '/usr', '/usr']
  for (const entry of hostDirectories) {
    args.push(...(entry.symlinkTarget ? ['--symlink', entry.symlinkTarget, entry.path] : ['--ro-bind', entry.path, entry.path]))
  }
  for (const file of ['/etc/ld.so.cache', '/etc/fonts', '/etc/passwd', '/etc/group', '/etc/nsswitch.conf', '/etc/machine-id', '/etc/localtime']) {
    args.push('--ro-bind-try', file, file)
  }
  args.push('--proc', '/proc', '--dev', '/dev', '--tmpfs', '/dev/shm', '--ro-bind-try', '/sys', '/sys', '--tmpfs', '/tmp')
  args.push('--ro-bind', appRoot, SANDBOX_APP_ROOT, '--bind', homeDirectory, SANDBOX_HOME, '--chdir', SANDBOX_HOME)
  args.push('--clearenv', '--setenv', 'PATH', DISABLED_PATH, '--setenv', 'HOME', SANDBOX_HOME, '--setenv', 'LC_ALL', 'C')
  return args
}

async function exists(target) {
  try {
    await access(target)
    return true
  } catch {
    return false
  }
}

async function sha256(file) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file)) hash.update(chunk)
  return hash.digest('hex')
}

async function hostDirectories() {
  const entries = []
  for (const directory of ['/lib', '/lib64', '/bin', '/sbin']) {
    try {
      const info = await lstat(directory)
      if (info.isSymbolicLink()) {
        const { stdout } = await execFileAsync('readlink', [directory])
        entries.push({ path: directory, symlinkTarget: stdout.trim() })
      } else {
        entries.push({ path: directory })
      }
    } catch {
      // Absent on this host.
    }
  }
  return entries
}

/** Whether unprivileged bubblewrap works here; CI runners and some distributions restrict user namespaces. */
async function probeSandbox() {
  try {
    await execFileAsync('bwrap', ['--ro-bind', '/', '/', '--unshare-all', '--die-with-parent', 'true'])
    return { available: true }
  } catch (error) {
    return { available: false, reason: (error?.stderr || error?.message || 'unknown error').toString().trim() }
  }
}

class Runner {
  constructor({ appRoot, homeDirectory, sandbox }) {
    this.appRoot = appRoot
    this.homeDirectory = homeDirectory
    this.sandbox = sandbox
  }

  /** Path of a file of the unpacked app as the checked process sees it. */
  appPath(...segments) {
    return path.join(this.sandbox ? SANDBOX_APP_ROOT : this.appRoot, ...segments)
  }

  get home() {
    return this.sandbox ? SANDBOX_HOME : this.homeDirectory
  }

  /** How to run `file` with the host PATH disabled, inside the sandbox when there is one. */
  command(file, args, extraEnv = {}) {
    if (this.sandbox) {
      const envArgs = Object.entries(extraEnv).flatMap(([key, value]) => ['--setenv', key, value])
      return ['bwrap', [...this.sandbox, ...envArgs, file, ...args], {}]
    }
    return [file, args, { env: { PATH: DISABLED_PATH, HOME: this.homeDirectory, LC_ALL: 'C', ...extraEnv }, cwd: this.homeDirectory }]
  }

  async run(file, args, extraEnv = {}, timeout = 120_000) {
    const [command, commandArgs, options] = this.command(file, args, extraEnv)
    return execFileAsync(command, commandArgs, { ...options, timeout, maxBuffer: 16 * 1024 * 1024 })
  }

  start(file, args, extraEnv = {}) {
    const [command, commandArgs, options] = this.command(file, args, extraEnv)
    return spawn(command, commandArgs, { ...options, stdio: 'pipe' })
  }
}

async function unpack(artifact, workDirectory) {
  const target = path.join(workDirectory, 'root')
  await mkdir(target, { recursive: true })
  if (artifact.kind === 'deb') {
    await execFileAsync('dpkg-deb', ['-x', artifact.file, target])
  } else if (artifact.kind === 'rpm') {
    await new Promise((resolve, reject) => {
      const rpm2cpio = spawn('rpm2cpio', [artifact.file], { stdio: ['ignore', 'pipe', 'inherit'] })
      const cpio = spawn('cpio', ['-idm', '--quiet', '--no-absolute-filenames'], { cwd: target, stdio: ['pipe', 'ignore', 'inherit'] })
      rpm2cpio.stdout.pipe(cpio.stdin)
      rpm2cpio.on('error', reject)
      cpio.on('error', reject)
      cpio.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`cpio exited with ${code}`))))
    })
  } else {
    await execFileAsync(artifact.file, ['--appimage-extract'], { cwd: target, env: { PATH: DISABLED_PATH }, maxBuffer: 64 * 1024 * 1024 })
  }

  for (const candidate of ['usr/lib/pecie', 'squashfs-root']) {
    const appRoot = path.join(target, candidate)
    if (await exists(path.join(appRoot, 'resources/app.asar'))) return appRoot
  }
  throw new Error('unpacked artifact has no resources/app.asar in the expected location')
}

async function checkMetadata(artifact, version) {
  if (artifact.kind === 'deb') {
    const { stdout } = await execFileAsync('dpkg-deb', ['-f', artifact.file, 'Package', 'Version'])
    if (!stdout.includes('Package: pecie') || !stdout.includes(`Version: ${version}`)) {
      throw new Error(`deb control fields do not match pecie ${version}:\n${stdout}`)
    }
  } else if (artifact.kind === 'rpm') {
    const dbpath = await mkdtemp(path.join(tmpdir(), 'pecie-rpmdb-'))
    try {
      const { stdout } = await execFileAsync('rpm', ['-qp', '--dbpath', dbpath, '--qf', '%{NAME} %{VERSION}', artifact.file])
      if (stdout.trim() !== `pecie ${version}`) throw new Error(`rpm header is "${stdout.trim()}", expected "pecie ${version}"`)
    } finally {
      await rm(dbpath, { recursive: true, force: true })
    }
  } else {
    // An AppImage has no package header; its version is checked inside app.asar below.
    return 'AppImage named for this version'
  }
  return `${artifact.kind} name and version match`
}

async function checkExportRuntime(runner) {
  const runtimeRoot = path.join(runner.appRoot, 'resources/export-runtime')
  const manifest = JSON.parse(await readFile(path.join(runtimeRoot, 'manifest.json'), 'utf8'))
  const capabilities = new Map((manifest.bundledCapabilities ?? []).map((entry) => [entry.capabilityId, entry]))
  for (const id of ['pandoc', 'weasyprint']) {
    const entry = capabilities.get(id)
    if (!entry) throw new Error(`export runtime manifest has no ${id}`)
    const file = path.join(runtimeRoot, entry.relativeExecutablePath)
    const [digest, info] = await Promise.all([sha256(file), stat(file)])
    if (digest !== entry.checksumSha256 || info.size !== entry.byteSize) throw new Error(`${id} does not match its manifest checksum`)
  }

  const weasyprintRoot = path.dirname(path.join(runtimeRoot, capabilities.get('weasyprint').relativeExecutablePath))
  await assertNoUnresolvedSharedObjects(
    weasyprintRoot,
    [path.join(weasyprintRoot, '_internal'), path.join(weasyprintRoot, '_internal/pillow.libs')],
    'artifact'
  )

  const pandoc = runner.appPath('resources/export-runtime', capabilities.get('pandoc').relativeExecutablePath)
  const weasyprint = runner.appPath('resources/export-runtime', capabilities.get('weasyprint').relativeExecutablePath)
  const { stdout: pandocVersion } = await runner.run(pandoc, ['--version'])
  if (!pandocVersion.startsWith(`pandoc ${capabilities.get('pandoc').version}`)) {
    throw new Error(`bundled pandoc reports "${pandocVersion.split('\n')[0]}"`)
  }

  await writeFile(path.join(runner.homeDirectory, 'smoke.md'), '# Pecie artifact smoke\n\nBundled export runtime.\n', 'utf8')
  await runner.run(pandoc, [
    path.join(runner.home, 'smoke.md'),
    '-f',
    'markdown',
    '-o',
    path.join(runner.home, 'smoke.pdf'),
    `--pdf-engine=${weasyprint}`,
    '--standalone'
  ])
  const pdf = await readFile(path.join(runner.homeDirectory, 'smoke.pdf'))
  if (pdf.length < 1000 || !pdf.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new Error('Markdown to PDF produced no valid PDF')
  return `export runtime: checksums, shared objects, pandoc ${capabilities.get('pandoc').version} + WeasyPrint ${capabilities.get('weasyprint').version} PDF`
}

async function checkElectronRuntime(runner, version, electronVersion) {
  const executable = runner.appPath(EXECUTABLE)
  const asar = runner.appPath('resources/app.asar')
  const probe = `
    const path = require('node:path')
    const asar = ${JSON.stringify(asar)}
    const Database = require(path.join(asar, 'node_modules/better-sqlite3'))
    const db = new Database(':memory:')
    console.log(JSON.stringify({
      electron: process.versions.electron,
      node: process.versions.node,
      appVersion: require(path.join(asar, 'package.json')).version,
      sqlite: db.prepare('select 41 + 1 as answer').get().answer
    }))
    db.close()
  `
  const { stdout } = await runner.run(executable, ['-e', probe], { ELECTRON_RUN_AS_NODE: '1' })
  const report = JSON.parse(stdout.trim().split('\n').at(-1))
  if (report.appVersion !== version) throw new Error(`app.asar reports version ${report.appVersion}, expected ${version}`)
  if (report.electron !== electronVersion) throw new Error(`runtime is Electron ${report.electron}, expected ${electronVersion}`)
  if (report.sqlite !== 42) throw new Error('native SQLite module did not answer')

  // The plugin host starts this binary with the permission model and no grants; it must deny every access.
  const permissionProbe = `
    const denied = ['fs.read', 'fs.write', 'child', 'worker'].every((scope) => process.permission && !process.permission.has(scope))
    let spawnBlocked = false
    try { require('node:child_process').spawnSync('true') } catch (error) { spawnBlocked = error.code === 'ERR_ACCESS_DENIED' }
    console.log(JSON.stringify({ denied, spawnBlocked }))
  `
  const { stdout: permissionOut } = await runner.run(
    executable,
    [permissionFlag(report.node), '--no-warnings', '-e', permissionProbe],
    { ELECTRON_RUN_AS_NODE: '1' }
  )
  const permission = JSON.parse(permissionOut.trim().split('\n').at(-1))
  if (!permission.denied || !permission.spawnBlocked) throw new Error(`permission model not enforced: ${permissionOut.trim()}`)
  return `Electron ${report.electron} (Node ${report.node}) runs relocated, app ${report.appVersion}, native SQLite, permission model enforced`
}

/** Starts the app under a virtual display and waits until its renderer has bootstrapped the settings. */
async function checkGuiLaunch(runner) {
  const executable = runner.appPath(EXECUTABLE)
  // The display binds go after the sandbox arguments, whose `--tmpfs /tmp` would otherwise hide them.
  const command = runner.sandbox
    ? [
        'sh',
        '-c',
        'exe="$1"; shift; exec bwrap "$@" --bind /tmp/.X11-unix /tmp/.X11-unix --ro-bind "$XAUTHORITY" /tmp/.pecie-xauth --setenv XAUTHORITY /tmp/.pecie-xauth --setenv DISPLAY "$DISPLAY" --setenv ELECTRON_DISABLE_SANDBOX 1 "$exe" --no-sandbox --disable-gpu',
        'sh',
        executable,
        ...runner.sandbox
      ]
    : [
        'sh',
        '-c',
        'exec env -i PATH=/nonexistent HOME="$1" LC_ALL=C ELECTRON_DISABLE_SANDBOX=1 DISPLAY="$DISPLAY" XAUTHORITY="$XAUTHORITY" "$2" --no-sandbox --disable-gpu',
        'sh',
        runner.homeDirectory,
        executable
      ]

  const child = spawn('xvfb-run', ['-a', '-s', '-screen 0 1280x800x24', ...command], { detached: true, stdio: 'ignore' })
  const exited = new Promise((resolve) => child.on('exit', (code, signal) => resolve(signal ?? code)))
  const logsDirectory = path.join(runner.homeDirectory, '.pecie/logs')
  try {
    const deadline = Date.now() + 90_000
    while (Date.now() < deadline) {
      const outcome = await Promise.race([exited, new Promise((resolve) => setTimeout(() => resolve(undefined), 1000))])
      if (outcome !== undefined) throw new Error(`app exited (${outcome}) before the renderer bootstrapped`)
      const logs = (await exists(logsDirectory)) ? await readdir(logsDirectory) : []
      for (const name of logs.filter((entry) => entry.startsWith('pecie-session-'))) {
        if ((await readFile(path.join(logsDirectory, name), 'utf8')).includes('"event":"bootstrap"')) {
          return 'app starts under a virtual display and the renderer bootstraps the settings'
        }
      }
    }
    throw new Error('renderer did not bootstrap within 90 s')
  } finally {
    try {
      process.kill(-child.pid, 'SIGKILL')
    } catch {
      // Already gone.
    }
  }
}

/** The server the app offers to AI assistants. Starting the app installs it; without that check it is copied the same way. */
async function checkAssistantServer(runner, version) {
  if (!(await exists(path.join(runner.homeDirectory, '.pecie/mcp/pecie-mcp.cjs')))) {
    const copy = copyServerCode(runner.appPath('resources/app.asar'), path.join(runner.home, '.pecie/mcp/pecie-mcp.cjs'))
    await runner.run(runner.appPath(EXECUTABLE), ['-e', copy], { ELECTRON_RUN_AS_NODE: '1' })
  }
  let start = (args, env) => runner.start(runner.appPath(EXECUTABLE), args, env)
  if (await exists(path.join(runner.appRoot, 'AppRun'))) {
    // Through the launcher of the AppImage, as on a system that limits user namespaces (Ubuntu 24.04 and later):
    // there it adds a flag for the app that the server must not take for its own.
    const denied = path.join(runner.homeDirectory, 'denied')
    await mkdir(denied)
    await writeFile(path.join(denied, 'unshare'), '#!/bin/sh\nexit 1\n', { mode: 0o755 })
    const PATH = `${path.join(runner.home, 'denied')}:/usr/bin:/bin`
    start = (args, env) => runner.start(runner.appPath('AppRun'), [...args, '--no-sandbox'], { ...env, PATH })
  }
  return smokeAssistantServer({ homeDirectory: runner.homeDirectory, seenHome: runner.home, version, start })
}

async function certify(artifact, context) {
  const workDirectory = await mkdtemp(path.join(tmpdir(), `pecie-cert-${artifact.kind}-`))
  const results = []
  try {
    results.push(await checkMetadata(artifact, context.version))
    const appRoot = await unpack(artifact, workDirectory)
    const homeDirectory = path.join(workDirectory, 'home')
    await mkdir(homeDirectory, { recursive: true })
    const sandbox = context.sandbox.available ? sandboxArgs({ appRoot, homeDirectory, hostDirectories: context.hostDirectories }) : null
    const runner = new Runner({ appRoot, homeDirectory, sandbox })
    results.push(await checkExportRuntime(runner))
    results.push(await checkElectronRuntime(runner, context.version, context.electronVersion))
    if (!context.skipGui) results.push(await checkGuiLaunch(runner))
    results.push(await checkAssistantServer(runner, context.version))
    const problems = await packageProblems({ ...artifact, root: path.join(workDirectory, 'root'), appRoot, version: context.version })
    if (problems.length > 0) throw new Error(`rules of the distributions:\n  - ${problems.join('\n  - ')}`)
    results.push('libraries, licence, menu entry, software centre card and icons follow the rules of the distributions')
    return results
  } finally {
    await rm(workDirectory, { recursive: true, force: true })
  }
}

async function main() {
  // Tools such as ldd answer in the system language; the checks parse their English output.
  process.env.LC_ALL = 'C'
  const version = JSON.parse(await readFile(path.join(repoRoot, 'apps/desktop/package.json'), 'utf8')).version
  const electronVersion = JSON.parse(await readFile(path.join(repoRoot, 'node_modules/electron/package.json'), 'utf8')).version
  const sandbox = await probeSandbox()
  const context = { version, electronVersion, sandbox, hostDirectories: await hostDirectories(), skipGui: process.argv.includes('--skip-gui') }

  console.log(`[certify-linux] pecie ${version}, Electron ${electronVersion}`)
  console.log(
    sandbox.available
      ? '[certify-linux] sandbox: bubblewrap, relocated app, no network, PATH disabled'
      : `[certify-linux] sandbox: bubblewrap unavailable (${sandbox.reason}); checks run with PATH disabled, without sandbox`
  )

  let failed = false
  for (const artifact of expectedArtifacts(version)) {
    const name = path.basename(artifact.file)
    if (!(await exists(artifact.file))) {
      console.error(`[certify-linux] FAIL ${name}: missing`)
      failed = true
      continue
    }
    try {
      for (const line of await certify(artifact, context)) console.log(`[certify-linux] ok   ${name}: ${line}`)
      console.log(`[certify-linux] PASS ${name}`)
    } catch (error) {
      failed = true
      console.error(`[certify-linux] FAIL ${name}: ${error instanceof Error ? error.message : error}`)
    }
  }

  if (failed) {
    process.exitCode = 1
    console.error('[certify-linux] certification failed')
  } else {
    console.log('[certify-linux] all Linux artifacts certified')
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main()
}
