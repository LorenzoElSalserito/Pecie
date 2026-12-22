import { access, chmod, copyFile, cp, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import crypto from 'node:crypto'
import path from 'node:path'
import process from 'node:process'
import { execFile, spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { assertNoSymlinks, assertNoUnresolvedSharedObjects } from './lib/export-runtime-integrity.mjs'
import { extractArchive } from './ensure-pandoc-runtime.mjs'

const execFileAsync = promisify(execFile)
const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptDirectory, '..')
const configPath = path.join(repoRoot, 'apps/desktop/export-runtime.config.json')
const targetKey = `${process.platform}-${process.arch}`
const buildRoot = path.join(repoRoot, 'build/weasyprint-runtime', targetKey)
const wheelDirectory = process.env.PECIE_WEASYPRINT_WHEEL_DIR
  ? path.resolve(process.env.PECIE_WEASYPRINT_WHEEL_DIR)
  : path.join(buildRoot, 'wheels')
const skipDownload = process.env.PECIE_WEASYPRINT_SKIP_DOWNLOAD === '1'
const venvDirectory = path.join(buildRoot, 'venv')
const distDirectory = path.join(buildRoot, 'dist')
const pyinstallerWorkDirectory = path.join(buildRoot, 'pyinstaller')
const specDirectory = path.join(buildRoot, 'spec')
const smokeHtmlPath = path.join(buildRoot, 'smoke.html')
const smokePdfPath = path.join(buildRoot, 'smoke.pdf')
const requireWeasyprintBundle =
  process.env.PECIE_REQUIRE_WEASYPRINT_BUNDLE === '1' || process.env.PECIE_RELEASE_CHECK === '1'
const forceBuild = process.env.PECIE_FORCE_WEASYPRINT_BUILD === '1'

// Libraries WeasyPrint opens by name at run time on macOS (see weasyprint/text/ffi.py), as Homebrew
// installs them with `brew install pango`. PyInstaller collects what each of them links to.
const MAC_LIBRARIES = [
  { name: 'libgobject-2.0.0.dylib', required: true },
  { name: 'libpango-1.0.0.dylib', required: true },
  { name: 'libharfbuzz.0.dylib', required: true },
  { name: 'libharfbuzz-subset.0.dylib', required: false },
  { name: 'libfontconfig.1.dylib', required: true },
  { name: 'libpangoft2-1.0.0.dylib', required: true }
]

// A user's Mac has no Homebrew font configuration: the bundled fontconfig reads the macOS font folders.
const MAC_FONTS_CONF = `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <dir>/System/Library/Fonts</dir>
  <dir>/Library/Fonts</dir>
  <dir>~/Library/Fonts</dir>
  <cachedir>~/Library/Caches/pecie/fontconfig</cachedir>
  <alias><family>serif</family><prefer><family>Times</family><family>New York</family></prefer></alias>
  <alias><family>sans-serif</family><prefer><family>Helvetica</family><family>Arial</family></prefer></alias>
  <alias><family>monospace</family><prefer><family>Menlo</family><family>Courier</family></prefer></alias>
</fontconfig>
`

// PyInstaller runtime hook: the frozen WeasyPrint opens its libraries by bare name, which macOS would look
// up outside the bundle. Point those names at the bundled copies, and use the bundled font configuration.
const MAC_RUNTIME_HOOK = `import glob
import os
import sys

_bundle = getattr(sys, '_MEIPASS', None)
if _bundle and sys.platform == 'darwin':
    _fonts_conf = os.path.join(_bundle, 'pecie-fontconfig', 'fonts.conf')
    if 'FONTCONFIG_FILE' not in os.environ and os.path.exists(_fonts_conf):
        os.environ['FONTCONFIG_FILE'] = _fonts_conf

    import cffi

    _dlopen = cffi.FFI.dlopen

    def _bundled(name):
        if not isinstance(name, str) or os.sep in name or not name.endswith('.dylib'):
            return name
        exact = os.path.join(_bundle, name)
        if os.path.exists(exact):
            return exact
        # 'libpango-1.0.dylib' is shipped as 'libpango-1.0.0.dylib'.
        stem = name[:-len('.dylib')]
        matches = sorted(glob.glob(os.path.join(glob.escape(_bundle), stem + '.*dylib')))
        return matches[0] if matches else name

    def _dlopen_bundled(self, name, *args, **kwargs):
        return _dlopen(self, _bundled(name), *args, **kwargs)

    cffi.FFI.dlopen = _dlopen_bundled
`

function commandName(command) {
  return process.platform === 'win32' ? `${command}.exe` : command
}

async function run(command, args, options = {}) {
  await new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd ?? repoRoot,
      env: options.env ?? process.env,
      stdio: 'inherit'
    })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`${command} ${args.join(' ')} failed with exit code ${code}`))
      }
    })
  })
}

async function fileHashSha256(targetPath) {
  const contents = await readFile(targetPath)
  return crypto.createHash('sha256').update(contents).digest('hex')
}

async function pathExists(targetPath) {
  return access(targetPath)
    .then(() => true)
    .catch(() => false)
}

/** Converts a small HTML page with the sidecar and checks the result is a PDF; returns its checksum. */
async function smokeTest(executable) {
  await writeFile(smokeHtmlPath, '<h1>Pecie WeasyPrint smoke</h1><p>Bundled runtime verification.</p>', 'utf8')
  await rm(smokePdfPath, { force: true })
  const { stderr } = await execFileAsync(executable, [smokeHtmlPath, smokePdfPath], { maxBuffer: 16 * 1024 * 1024 })
  if (stderr.trim()) console.log(stderr.trim())
  if (process.platform === 'darwin' && /Fontconfig error|could not import some external libraries/i.test(stderr)) {
    throw new Error('[weasyprint-runtime] the sidecar cannot load its fonts or libraries')
  }
  const pdf = await readFile(smokePdfPath)
  if (pdf.length < 1000 || pdf.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new Error('[weasyprint-runtime] smoke conversion produced no valid PDF')
  }
  return fileHashSha256(smokePdfPath)
}

async function homebrewPrefix() {
  if (process.env.HOMEBREW_PREFIX) return process.env.HOMEBREW_PREFIX
  const { stdout } = await execFileAsync('brew', ['--prefix'])
  return stdout.trim()
}

/** Linux and macOS: freezes the pinned WeasyPrint from PyPI with PyInstaller. */
async function buildWithPyInstaller(version, vendorExecutablePath) {
  await mkdir(buildRoot, { recursive: true })
  await mkdir(wheelDirectory, { recursive: true })

  if (!skipDownload) {
    await run('python3', ['-m', 'pip', 'download', '--only-binary=:all:', '--dest', wheelDirectory, `weasyprint==${version}`, 'pyinstaller'])
  }

  await rm(venvDirectory, { recursive: true, force: true })
  await run('python3', ['-m', 'venv', venvDirectory])

  const python = path.join(venvDirectory, 'bin', commandName('python'))
  await run(python, ['-m', 'pip', 'install', '--no-index', '--find-links', wheelDirectory, `weasyprint==${version}`, 'pyinstaller'])

  const extraArguments = []
  let pyinstallerEnv = process.env
  if (process.platform === 'darwin') {
    const prefix = await homebrewPrefix()
    const libraryDirectory = path.join(prefix, 'lib')
    for (const library of MAC_LIBRARIES) {
      const file = path.join(libraryDirectory, library.name)
      if (await pathExists(file)) {
        extraArguments.push('--add-binary', `${await realpath(file)}:.`)
      } else if (library.required) {
        throw new Error(`[weasyprint-runtime] ${file} is missing; install it with "brew install pango"`)
      }
    }
    const fontconfigDirectory = path.join(buildRoot, 'pecie-fontconfig')
    await mkdir(fontconfigDirectory, { recursive: true })
    await writeFile(path.join(fontconfigDirectory, 'fonts.conf'), MAC_FONTS_CONF, 'utf8')
    const runtimeHook = path.join(buildRoot, 'pecie_rth_weasyprint.py')
    await writeFile(runtimeHook, MAC_RUNTIME_HOOK, 'utf8')
    extraArguments.push('--add-data', `${fontconfigDirectory}:pecie-fontconfig`, '--runtime-hook', runtimeHook)
    // Lets the WeasyPrint hook of PyInstaller find the Homebrew libraries by name while it collects them.
    pyinstallerEnv = { ...process.env, DYLD_FALLBACK_LIBRARY_PATH: libraryDirectory }
  }

  await rm(distDirectory, { recursive: true, force: true })
  await rm(pyinstallerWorkDirectory, { recursive: true, force: true })
  await mkdir(specDirectory, { recursive: true })
  await run(
    python,
    [
      '-m',
      'PyInstaller',
      '--clean',
      '--noconfirm',
      '--name',
      'weasyprint',
      '--collect-all',
      'weasyprint',
      '--collect-all',
      'tinycss2',
      '--collect-all',
      'cssselect2',
      '--collect-all',
      'pyphen',
      '--collect-all',
      'fontTools',
      ...extraArguments,
      '--distpath',
      distDirectory,
      '--workpath',
      pyinstallerWorkDirectory,
      '--specpath',
      specDirectory,
      path.join(venvDirectory, 'bin', 'weasyprint')
    ],
    { env: pyinstallerEnv }
  )

  const builtExecutable = path.join(distDirectory, 'weasyprint', 'weasyprint')
  const smokePdfSha256 = await smokeTest(builtExecutable)

  await rm(path.dirname(vendorExecutablePath), { recursive: true, force: true })
  await mkdir(path.dirname(vendorExecutablePath), { recursive: true })
  // PyInstaller emits symlinks inside _internal (deduplicated shared objects such as
  // libjpeg/liblzma/libtiff pointing at pillow.libs, plus the fontconfig conf.d entries).
  // They must be materialised as real files: copying them as links would either keep a
  // build-machine absolute path or break once the tree is repacked by forge/deb/dmg,
  // leaving the sidecar with unresolved native dependencies on user machines.
  await cp(path.join(distDirectory, 'weasyprint'), path.dirname(vendorExecutablePath), {
    recursive: true,
    force: true,
    dereference: true
  })
  await chmod(vendorExecutablePath, 0o755)

  const vendorBundleRoot = path.dirname(vendorExecutablePath)
  await assertNoSymlinks(vendorBundleRoot, 'weasyprint-runtime')
  await assertNoUnresolvedSharedObjects(
    vendorBundleRoot,
    [path.join(vendorBundleRoot, '_internal'), path.join(vendorBundleRoot, '_internal/pillow.libs')],
    'weasyprint-runtime'
  )

  return { builder: 'pyinstaller', smokePdfSha256 }
}

/** Windows: the executable published with the pinned WeasyPrint release, checked against its pinned checksum. */
async function installReleaseAsset(targetConfig, vendorExecutablePath) {
  await mkdir(buildRoot, { recursive: true })
  const archivePath = path.join(buildRoot, targetConfig.assetName)
  const url = `${targetConfig.releaseBaseUrl}/${targetConfig.assetName}`
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`[weasyprint-runtime] download of ${url} failed: ${response.status} ${response.statusText}`)
  }
  await writeFile(archivePath, new Uint8Array(await response.arrayBuffer()))
  const archiveSha256 = await fileHashSha256(archivePath)
  if (archiveSha256 !== targetConfig.sha256) {
    throw new Error(`[weasyprint-runtime] ${targetConfig.assetName} checksum ${archiveSha256} does not match the pinned ${targetConfig.sha256}`)
  }

  const extractDirectory = path.join(buildRoot, 'extract')
  await rm(extractDirectory, { recursive: true, force: true })
  await mkdir(extractDirectory, { recursive: true })
  await extractArchive(archivePath, targetConfig.archiveType, extractDirectory)

  await rm(path.dirname(vendorExecutablePath), { recursive: true, force: true })
  await mkdir(path.dirname(vendorExecutablePath), { recursive: true })
  await copyFile(path.join(extractDirectory, targetConfig.archiveBinaryRelativePath), vendorExecutablePath)
  if (await pathExists(path.join(extractDirectory, 'LICENSE'))) {
    await copyFile(path.join(extractDirectory, 'LICENSE'), path.join(path.dirname(vendorExecutablePath), 'LICENSE'))
  }

  const smokePdfSha256 = await smokeTest(vendorExecutablePath)
  return { builder: 'release-asset', archiveSha256, smokePdfSha256 }
}

async function main() {
  const config = JSON.parse(await readFile(configPath, 'utf8'))
  const version = config?.weasyprint?.version
  const targetConfig = config?.weasyprint?.targets?.[targetKey]
  const supported =
    (targetConfig?.builder === 'pyinstaller' && ['linux-x64', 'darwin-x64', 'darwin-arm64'].includes(targetKey)) ||
    targetConfig?.builder === 'release-asset'
  if (!supported) {
    const message = `[weasyprint-runtime] no sidecar builder for ${targetKey}`
    if (requireWeasyprintBundle) {
      throw new Error(message)
    }
    console.log(`${message}. Skipping optional sidecar build for this platform.`)
    return
  }
  if (!version || !targetConfig.vendorBinaryRelativePath) {
    throw new Error(`[weasyprint-runtime] version or target not configured: ${targetKey}`)
  }

  const vendorExecutablePath = path.join(repoRoot, 'third_party/export-runtime', targetConfig.vendorBinaryRelativePath)
  if (!forceBuild && (await pathExists(vendorExecutablePath))) {
    console.log(`[weasyprint-runtime] existing ${targetKey} sidecar found at ${vendorExecutablePath}`)
    return
  }

  const result =
    targetConfig.builder === 'release-asset'
      ? await installReleaseAsset(targetConfig, vendorExecutablePath)
      : await buildWithPyInstaller(version, vendorExecutablePath)

  const metadata = {
    capabilityId: 'weasyprint',
    version,
    target: targetKey,
    verification: 'checksummed',
    ...result,
    checksumSha256: await fileHashSha256(vendorExecutablePath)
  }
  await writeFile(path.join(path.dirname(vendorExecutablePath), 'metadata.json'), JSON.stringify(metadata, null, 2), 'utf8')

  console.log(`[weasyprint-runtime] bundled ${targetKey} sidecar ${version} at ${vendorExecutablePath}`)
}

await main()
