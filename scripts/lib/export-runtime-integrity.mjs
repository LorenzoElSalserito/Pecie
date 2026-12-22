import { execFile } from 'node:child_process'
import { lstat, open, readdir, readlink } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

const elfMagic = Buffer.from([0x7f, 0x45, 0x4c, 0x46])

async function walk(root) {
  const entries = await readdir(root, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const entryPath = path.join(root, entry.name)
    if (entry.isSymbolicLink()) {
      files.push({ path: entryPath, kind: 'symlink' })
    } else if (entry.isDirectory()) {
      files.push(...(await walk(entryPath)))
    } else if (entry.isFile()) {
      files.push({ path: entryPath, kind: 'file' })
    }
  }

  return files
}

/**
 * Lists every symlink under `root`, with the raw target it points at.
 * A packaged runtime must contain none: symlinks either carry a build-machine
 * absolute path or get flattened/broken by the packaging steps downstream.
 */
export async function collectSymlinks(root) {
  const entries = await walk(root)
  const symlinks = []

  for (const entry of entries) {
    if (entry.kind === 'symlink') {
      symlinks.push({ path: entry.path, target: await readlink(entry.path) })
    }
  }

  return symlinks
}

export async function assertNoSymlinks(root, label) {
  const symlinks = await collectSymlinks(root)
  if (symlinks.length === 0) {
    return
  }

  const details = symlinks
    .map((entry) => `  ${path.relative(root, entry.path)} -> ${entry.target}`)
    .join('\n')
  throw new Error(
    `[${label}] runtime tree contains ${symlinks.length} symlink(s); expected real files only:\n${details}`
  )
}

async function isElfFile(filePath) {
  const stats = await lstat(filePath)
  if (!stats.isFile() || stats.size < elfMagic.length) {
    return false
  }

  const handle = await open(filePath, 'r')
  try {
    const header = Buffer.alloc(elfMagic.length)
    await handle.read(header, 0, elfMagic.length, 0)
    return header.equals(elfMagic)
  } finally {
    await handle.close()
  }
}

// Mach-O magic numbers, both byte orders, thin and universal binaries.
const machOMagics = new Set([0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe, 0xbebafeca])

async function isMachOFile(filePath) {
  const stats = await lstat(filePath)
  if (!stats.isFile() || stats.size < 4) {
    return false
  }

  const handle = await open(filePath, 'r')
  try {
    const header = Buffer.alloc(4)
    await handle.read(header, 0, 4, 0)
    return machOMagics.has(header.readUInt32BE(0))
  } finally {
    await handle.close()
  }
}

/**
 * Libraries a Mach-O binary loads from outside its bundle and outside the system, read from `otool -L`
 * output. `installName` is the binary's own identity (`otool -D`), which is not a dependency.
 */
export function externalDylibReferences(otoolOutput, installName = '') {
  return otoolOutput
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.endsWith(':'))
    .map((line) => line.replace(/\s+\(compatibility version.*$/, ''))
    .filter((reference) => reference !== installName)
    .filter((reference) => reference.startsWith('/') && !reference.startsWith('/usr/lib/') && !reference.startsWith('/System/'))
}

/** macOS: reports every Mach-O file under `root` that still loads a library from Homebrew or elsewhere outside the bundle. */
async function findExternalDylibReferences(root) {
  const entries = await walk(root)
  const unresolved = []

  for (const entry of entries) {
    if (entry.kind !== 'file' || !(await isMachOFile(entry.path))) {
      continue
    }

    const [{ stdout: dependencies }, { stdout: identity }] = await Promise.all([
      execFileAsync('/usr/bin/otool', ['-L', entry.path], { maxBuffer: 8 * 1024 * 1024 }),
      execFileAsync('/usr/bin/otool', ['-D', entry.path], { maxBuffer: 1024 * 1024 })
    ])
    const installName = identity.split('\n').map((line) => line.trim()).find((line) => line && !line.endsWith(':')) ?? ''
    const external = externalDylibReferences(dependencies, installName)
    if (external.length > 0) {
      unresolved.push({ path: entry.path, missing: [...new Set(external)] })
    }
  }

  return unresolved
}

/**
 * Resolves every ELF binary under `root` the way the sidecar loads them at runtime
 * (PyInstaller exports the bundle directories through LD_LIBRARY_PATH) and reports
 * shared objects the dynamic loader cannot find. On macOS it reports instead the Mach-O
 * files that load a library from outside the bundle and the system.
 */
export async function findUnresolvedSharedObjects(root, libraryDirectories) {
  if (process.platform === 'darwin') {
    return findExternalDylibReferences(root)
  }

  if (process.platform !== 'linux') {
    return []
  }

  const searchPath = libraryDirectories.join(path.delimiter)
  const entries = await walk(root)
  const unresolved = []

  for (const entry of entries) {
    if (entry.kind !== 'file' || !(await isElfFile(entry.path))) {
      continue
    }

    let stdout = ''
    try {
      ;({ stdout } = await execFileAsync('ldd', [entry.path], {
        // LC_ALL=C: the 'not found' marker below is only English when the locale is forced.
        env: { ...process.env, LC_ALL: 'C', LD_LIBRARY_PATH: searchPath },
        maxBuffer: 8 * 1024 * 1024
      }))
    } catch (error) {
      // `ldd` exits non-zero for static or non-dynamic executables (pandoc, data blobs).
      stdout = typeof error?.stdout === 'string' ? error.stdout : ''
    }

    const missing = stdout
      .split('\n')
      .filter((line) => line.includes('not found'))
      .map((line) => line.trim().split(/\s+/)[0])

    if (missing.length > 0) {
      unresolved.push({ path: entry.path, missing: [...new Set(missing)] })
    }
  }

  return unresolved
}

export async function assertNoUnresolvedSharedObjects(root, libraryDirectories, label) {
  const unresolved = await findUnresolvedSharedObjects(root, libraryDirectories)
  if (unresolved.length === 0) {
    return
  }

  const details = unresolved
    .map((entry) => `  ${path.relative(root, entry.path)} -> ${entry.missing.join(', ')}`)
    .join('\n')
  throw new Error(`[${label}] runtime has unresolved native dependencies:\n${details}`)
}
