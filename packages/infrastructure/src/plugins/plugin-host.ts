/**
 * Plugin host: the program each plugin hook runs in, plus the messages it exchanges with the main process.
 *
 * The host is a separate Node process (the app's own binary with `ELECTRON_RUN_AS_NODE`) started with the
 * Node permission model and no permission granted: no filesystem, child processes, workers or native addons.
 * Before running plugin code it also removes the module loader, the builtin-module globals that `node -e`
 * defines, `fetch` and the native binding accessors from its own globals, so code that escapes the `vm` context still finds nothing to load. The process is killed on
 * timeout, so a hung or hostile plugin never holds the main process. Every capability a plugin has goes through
 * a message the main process validates and checks against the manifest permissions.
 */

export type PluginApiMethod = 'writeDocument'

/** Main process → host. */
export type PluginHostRequest =
  | { type: 'run'; source: string; filename: string; hook: string; payload: unknown; permissions: string[] }
  | { type: 'api-result'; id: number; ok: true }
  | { type: 'api-result'; id: number; ok: false; error: string }

/** Host → main process. */
export type PluginHostMessage =
  | { type: 'ready' }
  | { type: 'api'; id: number; method: PluginApiMethod; request: unknown }
  | { type: 'result'; value: unknown }
  | { type: 'error'; message: string }

const MAX_ERROR_LENGTH = 2000

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Parses a message from the host; anything else is a protocol violation and returns null. */
export function parsePluginHostMessage(raw: unknown): PluginHostMessage | null {
  if (!isRecord(raw)) {
    return null
  }

  switch (raw.type) {
    case 'ready':
      return { type: 'ready' }
    case 'api':
      return Number.isSafeInteger(raw.id) && raw.method === 'writeDocument'
        ? { type: 'api', id: raw.id as number, method: raw.method, request: raw.request }
        : null
    case 'result':
      return 'value' in raw ? { type: 'result', value: raw.value } : null
    case 'error':
      return typeof raw.message === 'string' ? { type: 'error', message: raw.message.slice(0, MAX_ERROR_LENGTH) } : null
    default:
      return null
  }
}

/** Node 22.13+ and 23+ call the permission flag `--permission`; Electron 29 ships Node 20 (`--experimental-permission`). */
export function permissionFlag(nodeVersion: string): string {
  const [major = 0, minor = 0] = nodeVersion.replace(/^v/, '').split('.').map(Number)
  return major > 22 || (major === 22 && minor >= 13) ? '--permission' : '--experimental-permission'
}

export const PLUGIN_HOST_SOURCE = String.raw`
'use strict'
const vm = require('node:vm')
const send = process.send.bind(process)

// Fail closed: without the permission model the host must not run plugin code.
const permission = process.permission
if (!permission || ['fs.read', 'fs.write', 'child', 'worker'].some((scope) => permission.has(scope))) {
  send({ type: 'error', message: 'Plugin sandbox unavailable.' })
  process.exit(1)
}

const builtinModules = require('node:module').builtinModules
const removedGlobals = ['require', 'module', 'exports', '__filename', '__dirname', 'fetch', 'WebSocket', 'EventSource', 'Request', 'Response', 'Headers', 'FormData']

// Runs once the -e script has returned: node -e defines every builtin module (fs, net, http, ...) as a lazy
// global and restores the module global after the script, so removing them any earlier does not stick.
// Each name is then pinned to undefined, so nothing can bring it back.
function lockDownGlobals() {
  for (const name of [...builtinModules, ...removedGlobals]) {
    if (name === 'process' || name === 'console') continue
    try {
      delete globalThis[name]
      Object.defineProperty(globalThis, name, { value: undefined, writable: false, configurable: false })
    } catch {}
  }
  for (const name of ['binding', '_linkedBinding', 'dlopen']) {
    try { Object.defineProperty(process, name, { value: undefined, writable: false, configurable: false }) } catch {}
  }
}

const pending = new Map()
let nextId = 0

function callApi(method, request) {
  return new Promise((resolve, reject) => {
    const id = ++nextId
    pending.set(id, { resolve, reject })
    send({ type: 'api', id, method, request })
  })
}

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    Object.freeze(value)
    for (const nested of Object.values(value)) deepFreeze(nested)
  }
  return value
}

function reply(message) {
  try {
    send(message)
  } catch {
    send({ type: 'error', message: 'Plugin result must be a serializable object.' })
  }
}

process.on('message', async (message) => {
  if (!message || typeof message !== 'object') return
  if (message.type === 'api-result') {
    const call = pending.get(message.id)
    if (!call) return
    pending.delete(message.id)
    if (message.ok) call.resolve()
    else call.reject(new Error(String(message.error)))
    return
  }
  if (message.type !== 'run') return

  lockDownGlobals()
  try {
    const silent = () => undefined
    const pluginModule = { exports: {} }
    const context = vm.createContext({
      module: pluginModule,
      exports: pluginModule.exports,
      console: { log: silent, info: silent, warn: silent, error: silent, debug: silent }
    })
    new vm.Script(message.source, { filename: message.filename }).runInContext(context)
    const hooks = pluginModule.exports && pluginModule.exports.hooks
    const handler = hooks ? hooks[message.hook] : undefined
    if (typeof handler !== 'function') {
      reply({ type: 'result', value: null })
      return
    }
    const value = await handler({
      payload: deepFreeze(message.payload),
      permissions: Object.freeze(message.permissions.slice()),
      project: Object.freeze({
        writeDocument: (request) => callApi('writeDocument', JSON.parse(JSON.stringify(request ?? null)))
      })
    })
    const json = JSON.stringify(value === undefined ? null : value)
    reply({ type: 'result', value: json === undefined ? null : JSON.parse(json) })
  } catch (error) {
    reply({ type: 'error', message: error && typeof error.message === 'string' ? error.message : 'Plugin hook failed.' })
  }
})

send({ type: 'ready' })
`
