import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { parsePluginHostMessage, permissionFlag } from './plugin-host'
import { PluginRunner, type PluginRunnerOptions } from './plugin-runner'

/** Reaches the host's own realm from inside the plugin's `vm` context. */
const ESCAPE = `const escaped = (code) => this.constructor.constructor(code)()`

describe('plugin sandbox', () => {
  const cleanupPaths: string[] = []

  afterEach(async () => {
    await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { recursive: true, force: true })))
  })

  async function run(source: string, options: PluginRunnerOptions & { permissions?: string[]; projectPath?: string } = {}) {
    const appDataDirectory = await mkdtemp(path.join(tmpdir(), 'pecie-plugin-sandbox-'))
    cleanupPaths.push(appDataDirectory)
    const pluginDirectory = path.join(appDataDirectory, 'plugins', 'sandbox-probe')
    await mkdir(pluginDirectory, { recursive: true })
    await writeFile(
      path.join(pluginDirectory, 'plugin.json'),
      JSON.stringify({
        id: 'sandbox-probe',
        schemaVersion: 1,
        label: 'Sandbox probe',
        version: '0.1.0',
        entryPoint: 'index.js',
        permissions: options.permissions ?? ['project.read'],
        hooks: ['onProjectOpen']
      }),
      'utf8'
    )
    await writeFile(path.join(pluginDirectory, 'index.js'), `${ESCAPE}\n${source}`, 'utf8')
    return new PluginRunner(appDataDirectory, options).runHook({ pluginId: 'sandbox-probe', hook: 'onProjectOpen', payload: {}, projectPath: options.projectPath })
  }

  it('leaves escaped code without a module loader, network globals or native bindings', async () => {
    const result = await run(`
      module.exports.hooks = {
        onProjectOpen() {
          return {
            require: escaped('return typeof require'),
            module: escaped('return typeof module'),
            builtins: escaped('return ["fs", "net", "http", "https", "child_process", "worker_threads", "vm"].filter((name) => typeof globalThis[name] !== "undefined")'),
            fetch: escaped('return typeof fetch'),
            binding: escaped('return typeof process.binding'),
            linkedBinding: escaped('return typeof process._linkedBinding'),
            dlopen: escaped('return typeof process.dlopen'),
            env: escaped('return Object.keys(process.env).filter((key) => key !== "ELECTRON_RUN_AS_NODE").length')
          }
        }
      }
    `)

    expect(result).toEqual({
      require: 'undefined',
      module: 'undefined',
      builtins: [],
      fetch: 'undefined',
      binding: 'undefined',
      linkedBinding: 'undefined',
      dlopen: 'undefined',
      env: 0
    })
  })

  it('blocks dynamic import from escaped code', async () => {
    await expect(
      run(`
        module.exports.hooks = {
          async onProjectOpen() {
            await escaped('return import("node:fs")')
            return { imported: true }
          }
        }
      `)
    ).rejects.toThrow()
  })

  it('stops a hook that never settles and kills its process', async () => {
    await expect(run(`module.exports.hooks = { onProjectOpen: () => new Promise(() => {}) }`, { timeoutMs: 150 })).rejects.toThrow(/timed out after 150ms/)
  })

  it('reports a plugin that exits its process', async () => {
    await expect(run(`module.exports.hooks = { onProjectOpen() { escaped('process.exit(3)') } }`)).rejects.toThrow(/stopped unexpectedly \(exit code 3\)/)
  })

  it('contains a plugin that exhausts its memory', async () => {
    await expect(
      run(
        `module.exports.hooks = { onProjectOpen() { const hoard = []; for (;;) hoard.push(new Array(1e6).fill(hoard.length)) } }`,
        { timeoutMs: 10_000 }
      )
    ).rejects.toThrow(/stopped unexpectedly|timed out/)
  }, 20_000)

  it('rejects messages outside the protocol', async () => {
    await expect(run(`module.exports.hooks = { onProjectOpen() { escaped('process.send({ type: "shell", command: "rm" })'); return new Promise(() => {}) } }`)).rejects.toThrow(
      /invalid message/
    )
  })

  it('validates project writes before they reach the project API', async () => {
    const writes: unknown[] = []
    await expect(
      run(`module.exports.hooks = { onProjectOpen: (context) => context.project.writeDocument({ documentId: 42, markdown: 'x' }) }`, {
        permissions: ['project.read', 'project.write'],
        projectApi: { writeDocument: (request) => void writes.push(request) }
      })
    ).rejects.toThrow(/documentId/)
    expect(writes).toEqual([])
  })

  it('writes only into the project of the running hook', async () => {
    const writes: unknown[] = []
    await expect(
      run(`module.exports.hooks = { async onProjectOpen(context) { await context.project.writeDocument({ documentId: 'doc-1', markdown: '# New', projectPath: '/elsewhere' }); return { ok: true } } }`, {
        permissions: ['project.read', 'project.write'],
        projectPath: '/projects/current',
        projectApi: { writeDocument: (request, scope) => void writes.push({ request, scope }) }
      })
    ).resolves.toEqual({ ok: true })
    expect(writes).toEqual([{ request: { documentId: 'doc-1', markdown: '# New' }, scope: { projectPath: '/projects/current' } }])
  })

  it('runs the next hook normally after a crashed one', async () => {
    await expect(run(`module.exports.hooks = { onProjectOpen() { escaped('process.exit(1)') } }`)).rejects.toThrow()
    await expect(run(`module.exports.hooks = { onProjectOpen: () => ({ ok: true }) }`)).resolves.toEqual({ ok: true })
  })
})

describe('plugin host protocol', () => {
  it('accepts only the messages the host may send', () => {
    expect(parsePluginHostMessage({ type: 'ready' })).toEqual({ type: 'ready' })
    expect(parsePluginHostMessage({ type: 'result', value: { a: 1 } })).toEqual({ type: 'result', value: { a: 1 } })
    expect(parsePluginHostMessage({ type: 'api', id: 1, method: 'writeDocument', request: {} })).toEqual({ type: 'api', id: 1, method: 'writeDocument', request: {} })
    expect(parsePluginHostMessage({ type: 'api', id: 1, method: 'deleteProject', request: {} })).toBeNull()
    expect(parsePluginHostMessage({ type: 'api', id: '1', method: 'writeDocument' })).toBeNull()
    expect(parsePluginHostMessage({ type: 'error', message: 'x'.repeat(5000) })).toEqual({ type: 'error', message: 'x'.repeat(2000) })
    expect(parsePluginHostMessage({ type: 'result' })).toBeNull()
    expect(parsePluginHostMessage('ready')).toBeNull()
    expect(parsePluginHostMessage(null)).toBeNull()
  })

  it('picks the permission flag the bundled Node understands', () => {
    expect(permissionFlag('v20.9.0')).toBe('--experimental-permission')
    expect(permissionFlag('22.12.0')).toBe('--experimental-permission')
    expect(permissionFlag('22.13.0')).toBe('--permission')
    expect(permissionFlag('v24.1.0')).toBe('--permission')
  })
})
