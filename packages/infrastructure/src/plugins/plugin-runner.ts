import { spawn, type ChildProcess } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import type { PluginHook, PluginManifest } from '@pecie/schemas'
import { validatePluginManifest } from '@pecie/schemas'

import { PLUGIN_HOST_SOURCE, parsePluginHostMessage, permissionFlag, type PluginHostRequest } from './plugin-host'
import { assertPluginPermission, pluginDeclaresHook } from './plugin-permissions'

const PLUGINS_DIRECTORY_NAME = 'plugins'
const PLUGIN_MANIFEST_FILENAME = 'plugin.json'
const DEFAULT_TIMEOUT_MS = 1000
/** Starting the host process is not plugin time: a cold start of the app binary can take a few seconds. */
const HOST_STARTUP_TIMEOUT_MS = 15_000
const HOST_MEMORY_LIMIT_MB = 64
const MAX_DOCUMENT_ID_LENGTH = 512

export type PluginHookPayload = Record<string, unknown>
export type PluginHookResult = Record<string, unknown> | null

/** The project the running hook belongs to: plugins never choose where they write. */
export type PluginProjectScope = { projectPath?: string }

export type PluginProjectApi = {
  writeDocument?: (request: { documentId: string; markdown: string }, scope: PluginProjectScope) => Promise<void> | void
}

export type PluginRunnerOptions = {
  timeoutMs?: number
  projectApi?: PluginProjectApi
}

export type RunPluginHookRequest = {
  pluginId: string
  hook: PluginHook
  payload: PluginHookPayload
  projectPath?: string
}

export class PluginRunner {
  private readonly timeoutMs: number

  public constructor(
    private readonly appDataDirectory: string,
    private readonly options: PluginRunnerOptions = {}
  ) {
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  }

  public async runHook(request: RunPluginHookRequest): Promise<PluginHookResult> {
    const { manifest, pluginDirectory } = await this.loadManifest(request.pluginId)
    if (manifest.enabledByDefault === false || !pluginDeclaresHook(manifest, request.hook)) {
      return null
    }

    const entryPoint = this.resolveEntryPoint(pluginDirectory, manifest.entryPoint)
    const result = await this.runInHost(manifest, { projectPath: request.projectPath }, {
      type: 'run',
      source: await readFile(entryPoint, 'utf8'),
      filename: entryPoint,
      hook: request.hook,
      payload: JSON.parse(JSON.stringify(request.payload)) as unknown,
      permissions: [...manifest.permissions]
    })
    return this.toSerializableResult(result)
  }

  private async loadManifest(pluginId: string): Promise<{ manifest: PluginManifest; pluginDirectory: string }> {
    if (!/^[a-zA-Z0-9._-]+$/.test(pluginId)) {
      throw new Error('Invalid plugin id.')
    }

    const pluginDirectory = path.join(this.appDataDirectory, PLUGINS_DIRECTORY_NAME, pluginId)
    const manifestPath = path.join(pluginDirectory, PLUGIN_MANIFEST_FILENAME)
    const manifest = validatePluginManifest(JSON.parse(await readFile(manifestPath, 'utf8')))
    if (manifest.id !== pluginId) {
      throw new Error(`Plugin manifest id mismatch: expected "${pluginId}", found "${manifest.id}".`)
    }

    return { manifest, pluginDirectory }
  }

  private resolveEntryPoint(pluginDirectory: string, entryPoint: string): string {
    const resolved = path.resolve(pluginDirectory, entryPoint)
    const root = `${path.resolve(pluginDirectory)}${path.sep}`
    if (!resolved.startsWith(root)) {
      throw new Error('Plugin entryPoint is outside the plugin folder.')
    }
    return resolved
  }

  /** Runs one hook in a fresh host process and always kills it before settling. */
  private runInHost(manifest: PluginManifest, scope: PluginProjectScope, run: Extract<PluginHostRequest, { type: 'run' }>): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const host = spawnPluginHost()
      let settled = false
      let timer = setTimeout(() => finish(new Error('Plugin host did not start.')), HOST_STARTUP_TIMEOUT_MS)

      const finish = (error: Error | null, value?: unknown): void => {
        if (settled) {
          return
        }
        settled = true
        clearTimeout(timer)
        host.removeAllListeners()
        host.on('error', () => undefined)
        host.kill('SIGKILL')
        if (error) {
          reject(error)
        } else {
          resolve(value)
        }
      }

      const send = (message: PluginHostRequest): void => {
        if (!settled && host.connected) {
          host.send(message, (error) => {
            if (error) {
              finish(new Error(`Plugin host could not be reached: ${error.message}`))
            }
          })
        }
      }

      host.on('error', (error) => finish(new Error(`Plugin host could not start: ${error.message}`)))
      host.on('exit', (code, signal) => finish(new Error(`Plugin process stopped unexpectedly (${signal ?? `exit code ${code}`}).`)))
      host.on('message', (raw) => {
        const message = parsePluginHostMessage(raw)
        if (!message) {
          finish(new Error('Plugin sent an invalid message.'))
          return
        }

        switch (message.type) {
          case 'ready':
            clearTimeout(timer)
            timer = setTimeout(() => finish(new Error(`Plugin execution timed out after ${this.timeoutMs}ms.`)), this.timeoutMs)
            send(run)
            return
          case 'api':
            void this.handleApiCall(manifest, scope, message.request).then(
              () => send({ type: 'api-result', id: message.id, ok: true }),
              (error: unknown) => send({ type: 'api-result', id: message.id, ok: false, error: errorMessage(error) })
            )
            return
          case 'result':
            finish(null, message.value)
            return
          case 'error':
            finish(new Error(message.message))
        }
      })
    })
  }

  private async handleApiCall(manifest: PluginManifest, scope: PluginProjectScope, request: unknown): Promise<void> {
    assertPluginPermission(manifest, 'project.write')
    const { documentId, markdown } = (request ?? {}) as Record<string, unknown>
    if (typeof documentId !== 'string' || typeof markdown !== 'string') {
      throw new Error('writeDocument needs a documentId and markdown text.')
    }
    if (documentId.length === 0 || documentId.length > MAX_DOCUMENT_ID_LENGTH) {
      throw new Error('writeDocument needs a valid documentId.')
    }

    await this.options.projectApi?.writeDocument?.({ documentId, markdown }, scope)
  }

  private toSerializableResult(value: unknown): PluginHookResult {
    if (value === undefined || value === null) {
      return null
    }

    if (typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Plugin result must be a serializable object.')
    }

    return value as PluginHookResult
  }
}

function spawnPluginHost(): ChildProcess {
  const env: NodeJS.ProcessEnv = { ELECTRON_RUN_AS_NODE: '1' }
  if (process.platform === 'win32' && process.env.SystemRoot) {
    env.SystemRoot = process.env.SystemRoot
  }

  return spawn(
    process.execPath,
    [permissionFlag(process.versions.node), `--max-old-space-size=${HOST_MEMORY_LIMIT_MB}`, '--no-warnings', '-e', PLUGIN_HOST_SOURCE],
    { cwd: tmpdir(), env, stdio: ['ignore', 'ignore', 'ignore', 'ipc'], windowsHide: true }
  )
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Plugin API call failed.'
}
