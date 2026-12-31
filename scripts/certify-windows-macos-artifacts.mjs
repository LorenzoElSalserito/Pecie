// Certifies the Windows installer (exe) and the macOS disk image (dmg) on the files that ship, not on the
// source tree. It runs on the system that built them, right after packaging (make:win and make:mac:dmg).
//
// The app is installed (Windows) or copied out of the disk image (macOS) into a temporary folder whose name
// has a space, so it runs from a path it was never built for. Every checked process runs with the host PATH
// disabled. Checks:
//   - the version inside app.asar, and on macOS the bundle's Info.plist, match apps/desktop/package.json
//   - the bundled export runtimes match the checksums in their manifest and convert Markdown to PDF
//     (pandoc + WeasyPrint); on macOS no library of the WeasyPrint sidecar loads from outside the bundle;
//     the bundled fonts are there
//   - the Electron runtime starts in Node mode, loads the native SQLite module and enforces the Node
//     permission model the plugin host depends on
//   - the app itself starts and its renderer reaches the settings bootstrap
//   - the server for AI assistants answers from the shipped runtime
//   - on Windows, the uninstaller removes the app
//
// Usage: node scripts/certify-windows-macos-artifacts.mjs [--skip-gui]
// The temporary folder is removed at the end.

import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { access, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { permissionFlag } from './certify-linux-artifacts.mjs'
import { copyServerCode, smokeAssistantServer } from './lib/assistant-server-smoke.mjs'
import { assertNoUnresolvedSharedObjects } from './lib/export-runtime-integrity.mjs'

const execFileAsync = promisify(execFile)
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const RELOCATED_FOLDER = 'Pecie relocated'
const FONT_EXTENSIONS = new Set(['.ttf', '.otf', '.woff', '.woff2'])
// Variables that would let a checked process find programs or libraries outside the app.
const HOST_LOOKUP_VARIABLES = new Set([
  'PATH',
  'PYTHONHOME',
  'PYTHONPATH',
  'NODE_OPTIONS',
  'NODE_PATH',
  'LD_LIBRARY_PATH',
  'DYLD_LIBRARY_PATH',
  'DYLD_FALLBACK_LIBRARY_PATH',
  'ELECTRON_RUN_AS_NODE'
])

export function expectedInstaller(version, buildRoot = path.join(repoRoot, 'build/desktop')) {
  return path.join(buildRoot, 'windows', `pecie-${version}-Setup.exe`)
}

/** The disk image the dmg maker writes for this version and processor type. */
export function expectedDiskImage(version, arch, buildRoot = path.join(repoRoot, 'build/desktop')) {
  return path.join(buildRoot, 'forge/make', `pecie-${version}-${arch}.dmg`)
}

/**
 * Silent, per-user install into `installDirectory`. The installer reads the folder back from `/D=` with a
 * parser that splits the command line at spaces unless the value is quoted, so the value goes in quotes and
 * the arguments are passed verbatim; `/D=` comes last, as NSIS expects.
 */
export function nsisInstallArguments(installDirectory) {
  return ['/S', '/currentuser', `/D="${installDirectory}"`]
}

/** Where the executable and the resources folder are inside the installed app or the app bundle. */
export function appLayout(platform, appRoot) {
  if (platform === 'win32') return { executable: path.join(appRoot, 'pecie.exe'), resources: path.join(appRoot, 'resources') }
  if (platform === 'darwin') {
    return { executable: path.join(appRoot, 'Contents/MacOS/pecie'), resources: path.join(appRoot, 'Contents/Resources') }
  }
  return { executable: path.join(appRoot, 'pecie'), resources: path.join(appRoot, 'resources') }
}

/**
 * The environment of a checked process: the host's, without the variables that point to programs or
 * libraries elsewhere (any spelling, as Windows ignores case), and with PATH set to a folder that does not exist.
 */
export function checkedEnvironment(base, platform, extra = {}) {
  const env = {}
  for (const [key, value] of Object.entries(base)) {
    if (!HOST_LOOKUP_VARIABLES.has(key.toUpperCase())) env[key] = value
  }
  return { ...env, PATH: platform === 'win32' ? 'C:\\nonexistent' : '/nonexistent', ...extra }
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

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

/** On GitHub Actions, also writes the line as an annotation, which the run page shows without opening the log. */
function annotate(level, title, message) {
  if (process.env.GITHUB_ACTIONS !== 'true') return
  const escape = (text) => String(text).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')
  console.log(`::${level} title=${escape(title).replace(/[:,]/g, ' ')}::${escape(message)}`)
}

/** Runs `file` with the host PATH disabled and `homeDirectory` as HOME and working folder. */
function run(file, args, homeDirectory, extraEnv = {}, timeout = 180_000) {
  return execFileAsync(file, args, {
    env: checkedEnvironment(process.env, process.platform, { HOME: homeDirectory, ...extraEnv }),
    cwd: homeDirectory,
    timeout,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true
  })
}

async function installWindows(installer, workDirectory) {
  const appRoot = path.join(workDirectory, RELOCATED_FOLDER, 'pecie')
  await mkdir(path.dirname(appRoot), { recursive: true })
  await new Promise((resolve, reject) => {
    const child = spawn(installer, nsisInstallArguments(appRoot), { windowsVerbatimArguments: true, windowsHide: true, stdio: 'ignore' })
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error('the installer did not finish within 5 minutes'))
    }, 300_000)
    child.on('error', (error) => {
      clearTimeout(timer)
      reject(error)
    })
    child.on('exit', (code) => {
      clearTimeout(timer)
      if (code === 0) resolve()
      else reject(new Error(`the installer exited with ${code}`))
    })
  })
  // Give the installer a little time in case it finishes the copy in a child process.
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    if (await exists(appLayout('win32', appRoot).executable)) return appRoot
    await sleep(1000)
  }
  const elsewhere = [
    appRoot.slice(0, appRoot.indexOf(' ')),
    path.join(process.env.LOCALAPPDATA ?? path.join(homedir(), 'AppData/Local'), 'Programs', 'pecie')
  ]
  const found = []
  for (const candidate of elsewhere) {
    if (await exists(appLayout('win32', candidate).executable)) found.push(candidate)
  }
  throw new Error(
    `the installer reported success, but ${appRoot} has no pecie.exe` + (found.length ? `; the app went to ${found.join(' and ')}` : '')
  )
}

async function extractMac(diskImage, workDirectory) {
  const mountPoint = path.join(workDirectory, 'mount')
  await mkdir(mountPoint, { recursive: true })
  await execFileAsync('/usr/bin/hdiutil', ['attach', '-nobrowse', '-readonly', '-noautoopen', '-mountpoint', mountPoint, diskImage])
  try {
    const bundles = (await readdir(mountPoint)).filter((name) => name.endsWith('.app'))
    if (bundles.length !== 1) throw new Error(`the disk image holds ${bundles.length} app bundles, expected 1`)
    const appRoot = path.join(workDirectory, RELOCATED_FOLDER, bundles[0])
    await mkdir(path.dirname(appRoot), { recursive: true })
    // ditto keeps the code signatures, extended attributes and permissions of the bundle.
    await execFileAsync('/usr/bin/ditto', [path.join(mountPoint, bundles[0]), appRoot])
    return appRoot
  } finally {
    await execFileAsync('/usr/bin/hdiutil', ['detach', mountPoint, '-force']).catch(() => {})
  }
}

async function checkMacBundle(appRoot, version) {
  const plist = path.join(appRoot, 'Contents/Info.plist')
  const read = async (key) => (await execFileAsync('/usr/bin/plutil', ['-extract', key, 'raw', '-o', '-', plist])).stdout.trim()
  const [shortVersion, identifier] = await Promise.all([read('CFBundleShortVersionString'), read('CFBundleIdentifier')])
  if (shortVersion !== version) throw new Error(`Info.plist reports version ${shortVersion}, expected ${version}`)
  if (identifier !== 'com.pecie.desktop') throw new Error(`Info.plist reports bundle identifier ${identifier}`)
  // The signature is reported, not required: the release is not signed with a Developer ID yet.
  let signature = 'unsigned'
  try {
    const { stderr } = await execFileAsync('/usr/bin/codesign', ['-dv', appRoot])
    signature = /Signature=adhoc/.test(stderr) ? 'ad-hoc signature' : (stderr.match(/^Authority=(.*)$/m)?.[1] ?? 'signed')
  } catch {
    // codesign exits non-zero on an unsigned bundle.
  }
  return `bundle com.pecie.desktop ${shortVersion}, ${signature}`
}

export async function checkExportRuntime(layout, homeDirectory) {
  const runtimeRoot = path.join(layout.resources, 'export-runtime')
  const manifest = JSON.parse(await readFile(path.join(runtimeRoot, 'manifest.json'), 'utf8'))
  const capabilities = new Map((manifest.bundledCapabilities ?? []).map((entry) => [entry.capabilityId, entry]))
  const executables = {}
  for (const id of ['pandoc', 'weasyprint']) {
    const entry = capabilities.get(id)
    if (!entry) throw new Error(`export runtime manifest has no ${id}`)
    const file = path.join(runtimeRoot, entry.relativeExecutablePath)
    const [digest, info] = await Promise.all([sha256(file), stat(file)])
    if (digest !== entry.checksumSha256 || info.size !== entry.byteSize) throw new Error(`${id} does not match its manifest checksum`)
    executables[id] = file
  }
  // macOS: no library of the WeasyPrint sidecar may load from Homebrew or elsewhere outside the bundle.
  await assertNoUnresolvedSharedObjects(path.dirname(executables.weasyprint), [], 'artifact')

  const { stdout: pandocVersion } = await run(executables.pandoc, ['--version'], homeDirectory)
  if (!pandocVersion.startsWith(`pandoc ${capabilities.get('pandoc').version}`)) {
    throw new Error(`bundled pandoc reports "${pandocVersion.split(/\r?\n/)[0]}"`)
  }

  const markdown = path.join(homeDirectory, 'smoke.md')
  const pdfFile = path.join(homeDirectory, 'smoke.pdf')
  await writeFile(markdown, '# Pecie artifact smoke\n\nBundled export runtime.\n', 'utf8')
  await run(executables.pandoc, [markdown, '-f', 'markdown', '-o', pdfFile, `--pdf-engine=${executables.weasyprint}`, '--standalone'], homeDirectory)
  const pdf = await readFile(pdfFile)
  if (pdf.length < 1000 || !pdf.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new Error('Markdown to PDF produced no valid PDF')

  let fonts = 0
  const countFonts = async (directory) => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.isDirectory()) await countFonts(path.join(directory, entry.name))
      else if (FONT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) fonts += 1
    }
  }
  await countFonts(path.join(layout.resources, 'fonts'))
  if (fonts === 0) throw new Error('the app has no bundled fonts')

  return `export runtime: checksums, pandoc ${capabilities.get('pandoc').version} + WeasyPrint ${capabilities.get('weasyprint').version} PDF, ${fonts} bundled fonts`
}

export async function checkElectronRuntime(layout, homeDirectory, version, electronVersion) {
  const asar = path.join(layout.resources, 'app.asar')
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
  const { stdout } = await run(layout.executable, ['-e', probe], homeDirectory, { ELECTRON_RUN_AS_NODE: '1' })
  const report = JSON.parse(stdout.trim().split(/\r?\n/).at(-1))
  if (report.appVersion !== version) throw new Error(`app.asar reports version ${report.appVersion}, expected ${version}`)
  if (report.electron !== electronVersion) throw new Error(`runtime is Electron ${report.electron}, expected ${electronVersion}`)
  if (report.sqlite !== 42) throw new Error('native SQLite module did not answer')

  // The plugin host starts this binary with the permission model and no grants; it must deny every access.
  const permissionProbe = `
    const denied = ['fs.read', 'fs.write', 'child', 'worker'].every((scope) => process.permission && !process.permission.has(scope))
    let spawnBlocked = false
    try { require('node:child_process').spawnSync(process.execPath) } catch (error) { spawnBlocked = error.code === 'ERR_ACCESS_DENIED' }
    console.log(JSON.stringify({ denied, spawnBlocked }))
  `
  const { stdout: permissionOut } = await run(
    layout.executable,
    [permissionFlag(report.node), '--no-warnings', '-e', permissionProbe],
    homeDirectory,
    { ELECTRON_RUN_AS_NODE: '1' }
  )
  const permission = JSON.parse(permissionOut.trim().split(/\r?\n/).at(-1))
  if (!permission.denied || !permission.spawnBlocked) throw new Error(`permission model not enforced: ${permissionOut.trim()}`)
  return `Electron ${report.electron} (Node ${report.node}) runs relocated, app ${report.appVersion}, native SQLite, permission model enforced`
}

/** The server the app offers to AI assistants. Starting the app installs it; without that check it is copied the same way. */
async function checkAssistantServer(layout, homeDirectory, version) {
  const server = path.join(homeDirectory, '.pecie/mcp/pecie-mcp.cjs')
  if (!(await exists(server))) {
    await run(layout.executable, ['-e', copyServerCode(path.join(layout.resources, 'app.asar'), server)], homeDirectory, { ELECTRON_RUN_AS_NODE: '1' })
  }
  return smokeAssistantServer({
    homeDirectory,
    version,
    start: (args, env) =>
      spawn(layout.executable, args, {
        env: checkedEnvironment(process.env, process.platform, { HOME: homeDirectory, ...env }),
        cwd: homeDirectory,
        stdio: 'pipe',
        windowsHide: true
      })
  })
}

async function sessionLogs(directories) {
  const files = []
  for (const directory of directories) {
    if (!(await exists(directory))) continue
    for (const name of await readdir(directory)) {
      if (name.startsWith('pecie-session-')) files.push(path.join(directory, name))
    }
  }
  return files
}

/**
 * Starts the app and waits until its renderer has bootstrapped the settings. The app keeps its data under
 * the home folder of the system, which on Windows does not follow HOME, so both places are watched and only
 * session logs written by this launch count.
 */
export async function checkGuiLaunch(layout, homeDirectory) {
  const logDirectories = [...new Set([path.join(homeDirectory, '.pecie/logs'), path.join(homedir(), '.pecie/logs')])]
  const earlier = new Set(await sessionLogs(logDirectories))
  const child = spawn(layout.executable, ['--disable-gpu'], {
    env: checkedEnvironment(process.env, process.platform, { HOME: homeDirectory }),
    cwd: homeDirectory,
    detached: process.platform !== 'win32',
    stdio: 'ignore'
  })
  const exited = new Promise((resolve) => {
    child.on('exit', (code, signal) => resolve(signal ?? code))
    child.on('error', (error) => resolve(error.message))
  })
  try {
    const deadline = Date.now() + 120_000
    while (Date.now() < deadline) {
      const outcome = await Promise.race([exited, sleep(1000).then(() => undefined)])
      if (outcome !== undefined) throw new Error(`app exited (${outcome}) before the renderer bootstrapped`)
      for (const file of await sessionLogs(logDirectories)) {
        if (!earlier.has(file) && (await readFile(file, 'utf8')).includes('"event":"bootstrap"')) {
          return 'app starts and the renderer bootstraps the settings'
        }
      }
    }
    throw new Error('renderer did not bootstrap within 120 s')
  } finally {
    if (process.platform === 'win32') {
      const taskkill = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'taskkill.exe')
      await execFileAsync(taskkill, ['/PID', String(child.pid), '/T', '/F']).catch(() => {})
    } else {
      try {
        process.kill(-child.pid, 'SIGKILL')
      } catch {
        // Already gone.
      }
    }
    await Promise.race([exited, sleep(10_000)])
  }
}

async function uninstallWindows(appRoot) {
  const uninstaller = path.join(appRoot, 'Uninstall pecie.exe')
  if (!(await exists(uninstaller))) throw new Error('the installed app has no uninstaller')
  await execFileAsync(uninstaller, ['/S'], { windowsHide: true, timeout: 300_000 })
  // The uninstaller copies itself to a temporary folder and returns at once: wait for the app to go.
  const deadline = Date.now() + 120_000
  while (Date.now() < deadline) {
    if (!(await exists(appLayout('win32', appRoot).executable))) return 'the uninstaller removes the app'
    await sleep(1000)
  }
  throw new Error('pecie.exe is still there 2 minutes after the uninstaller ran')
}

async function certify(context, workDirectory, homeDirectory) {
  const results = []
  if (context.platform === 'win32') {
    const appRoot = await installWindows(context.artifact, workDirectory)
    results.push(`installed per user into "${path.join(RELOCATED_FOLDER, 'pecie')}"`)
    const layout = appLayout('win32', appRoot)
    results.push(await checkExportRuntime(layout, homeDirectory))
    results.push(await checkElectronRuntime(layout, homeDirectory, context.version, context.electronVersion))
    if (!context.skipGui) results.push(await checkGuiLaunch(layout, homeDirectory))
    results.push(await checkAssistantServer(layout, homeDirectory, context.version))
    results.push(await uninstallWindows(appRoot))
  } else {
    const appRoot = await extractMac(context.artifact, workDirectory)
    results.push(`copied out of the disk image into "${path.join(RELOCATED_FOLDER, path.basename(appRoot))}"`)
    results.push(await checkMacBundle(appRoot, context.version))
    const layout = appLayout('darwin', appRoot)
    results.push(await checkExportRuntime(layout, homeDirectory))
    results.push(await checkElectronRuntime(layout, homeDirectory, context.version, context.electronVersion))
    if (!context.skipGui) results.push(await checkGuiLaunch(layout, homeDirectory))
    results.push(await checkAssistantServer(layout, homeDirectory, context.version))
  }
  return results
}

async function main() {
  const platform = process.platform
  if (platform !== 'win32' && platform !== 'darwin') {
    throw new Error('this script certifies the Windows and macOS artifacts; Linux has certify-linux-artifacts.mjs')
  }
  const label = platform === 'win32' ? '[certify-windows]' : '[certify-macos]'
  const version = JSON.parse(await readFile(path.join(repoRoot, 'apps/desktop/package.json'), 'utf8')).version
  const electronVersion = JSON.parse(await readFile(path.join(repoRoot, 'node_modules/electron/package.json'), 'utf8')).version
  const skipGui = process.argv.includes('--skip-gui')
  console.log(`${label} pecie ${version}, Electron ${electronVersion}, ${process.arch}; checked processes run relocated with PATH disabled`)

  let artifact
  try {
    artifact = platform === 'win32' ? expectedInstaller(version) : expectedDiskImage(version, process.arch)
    if (!(await exists(artifact))) throw new Error(`${artifact} is missing`)
  } catch (error) {
    process.exitCode = 1
    console.error(`${label} FAIL ${error instanceof Error ? error.message : error}`)
    annotate('error', label, error instanceof Error ? error.message : error)
    return
  }

  const name = path.basename(artifact)
  const workDirectory = await mkdtemp(path.join(tmpdir(), 'pecie-cert-'))
  const homeDirectory = path.join(workDirectory, 'home')
  await mkdir(homeDirectory, { recursive: true })
  try {
    const context = { platform, artifact, version, electronVersion, skipGui }
    const results = await certify(context, workDirectory, homeDirectory)
    for (const line of results) console.log(`${label} ok   ${name}: ${line}`)
    console.log(`${label} PASS ${name}`)
    annotate('notice', `${label} PASS ${name}`, results.join('\n'))
    console.log(`${label} ${platform === 'win32' ? 'Windows installer' : 'macOS disk image'} certified`)
  } catch (error) {
    process.exitCode = 1
    console.error(`${label} FAIL ${name}: ${error instanceof Error ? error.message : error}`)
    console.error(`${label} certification failed`)
    annotate('error', `${label} FAIL ${name}`, error instanceof Error ? error.stack ?? error.message : error)
  } finally {
    await rm(workDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 1000 }).catch(() => {})
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main()
}
