/**
 * The Model Context Protocol, without transport: one JSON-RPC message in, its
 * answer out.
 *
 * Two forms are spoken. In the current one (2026-07-28) nothing is negotiated:
 * every request says its protocol version and the client's capabilities in
 * `_meta`, and `server/discover` tells what the server offers. Assistants that
 * still open with `initialize` (2025-11-25 and 2025-06-18) get that handshake,
 * which serves the rest of the process in the older form. Nothing else is kept
 * between requests.
 */
const MCP_VERSION = '2026-07-28'
const MCP_LEGACY_VERSIONS = ['2025-11-25', '2025-06-18'] as const

const META = 'io.modelcontextprotocol/'
/** How long a client may keep the tool list: short, because the permission to write can change. */
const TTL_MS = 60_000

export const RPC = {
  parse: -32700,
  invalidRequest: -32600,
  methodNotFound: -32601,
  invalidParams: -32602,
  internal: -32603,
  unsupportedVersion: -32022
} as const

export interface McpTool {
  name: string
  title: string
  description: string
  inputSchema: { type: 'object'; properties: Record<string, unknown>; required?: string[]; additionalProperties: false }
  annotations: { readOnlyHint: boolean; destructiveHint: boolean; idempotentHint: boolean; openWorldHint: boolean }
  /** The answer as text blocks; throws `ToolError` for what the assistant can correct. The signal stops it. */
  run(args: Record<string, unknown>, signal?: AbortSignal): Promise<string[]>
}

/** A refusal the assistant should read, to correct itself or tell the person: not a protocol error. */
export class ToolError extends Error {}

class RpcError extends Error {
  public constructor(
    public readonly code: number,
    message: string,
    public readonly data?: unknown
  ) {
    super(message)
  }
}

interface McpServerOptions {
  info: { name: string; title: string; version: string }
  instructions: string
  /** The tools offered now, in a fixed order: asked again at every request. */
  tools: () => Promise<McpTool[]> | McpTool[]
  /** Unexpected failures, for the log: the assistant only learns that the tool failed. */
  onFailure?: (error: unknown) => void
}

type JsonObject = Record<string, unknown>
export type McpResponse =
  | { jsonrpc: '2.0'; id: string | number; result: JsonObject }
  | { jsonrpc: '2.0'; id?: string | number; error: { code: number; message: string; data?: unknown } }

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isId = (value: unknown): value is string | number => typeof value === 'string' || Number.isInteger(value)

/** An error about a message whose id could not be read has none. */
export function errorResponse(id: string | number | undefined, code: number, message: string, data?: unknown): McpResponse {
  return { jsonrpc: '2.0', ...(id === undefined ? {} : { id }), error: { code, message, ...(data === undefined ? {} : { data }) } }
}

export class McpServer {
  /** Set by `initialize`: from then on requests need no metadata of their own. */
  private legacy = false

  public constructor(private readonly options: McpServerOptions) {}

  /** The answer to `message`, or null for a notification. The signal stops the tool at work. */
  public async handle(message: unknown, signal?: AbortSignal): Promise<McpResponse | null> {
    if (!isObject(message) || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
      const id = isObject(message) && isId(message.id) ? message.id : undefined
      return errorResponse(id, RPC.invalidRequest, 'Invalid request')
    }
    if (!('id' in message)) return null
    if (!isId(message.id)) return errorResponse(undefined, RPC.invalidRequest, 'The id must be a string or an integer')
    const id = message.id
    try {
      const params = message.params === undefined ? {} : message.params
      if (!isObject(params)) throw new RpcError(RPC.invalidParams, 'params must be an object')
      const modern = this.isModern(message.method, params)
      return { jsonrpc: '2.0', id, result: await this.answer(message.method, params, modern, signal) }
    } catch (error) {
      if (error instanceof RpcError) return errorResponse(id, error.code, error.message, error.data)
      this.options.onFailure?.(error)
      return errorResponse(id, RPC.internal, 'Internal error')
    }
  }

  /** Whether the request is in the current form; without its metadata it is malformed, unless the client opened with `initialize`. */
  private isModern(method: string, params: JsonObject): boolean {
    const meta = isObject(params._meta) ? params._meta : {}
    const version = meta[`${META}protocolVersion`]
    if (version === undefined && method === 'initialize') this.legacy = true
    if (version === undefined && this.legacy && method !== 'server/discover') return false
    if (typeof version !== 'string') {
      throw new RpcError(RPC.invalidParams, `Missing _meta field ${META}protocolVersion`)
    }
    if (version !== MCP_VERSION) {
      throw new RpcError(RPC.unsupportedVersion, 'Unsupported protocol version', {
        supported: [MCP_VERSION],
        requested: version
      })
    }
    if (!isObject(meta[`${META}clientCapabilities`])) {
      throw new RpcError(RPC.invalidParams, `Missing _meta field ${META}clientCapabilities`)
    }
    return true
  }

  private async answer(method: string, params: JsonObject, modern: boolean, signal?: AbortSignal): Promise<JsonObject> {
    const complete = (result: JsonObject): JsonObject =>
      modern ? { resultType: 'complete', ...result, _meta: { [`${META}serverInfo`]: this.options.info } } : result
    const cached = (result: JsonObject): JsonObject =>
      complete(modern ? { ...result, ttlMs: TTL_MS, cacheScope: 'private' } : result)
    const capabilities = { tools: { listChanged: false } }

    switch (method) {
      case 'server/discover':
        return cached({
          supportedVersions: [MCP_VERSION],
          capabilities,
          instructions: this.options.instructions
        })
      case 'tools/list':
        return cached({
          tools: (await this.options.tools()).map(({ name, title, description, inputSchema, annotations }) => ({
            name,
            title,
            description,
            inputSchema,
            annotations
          }))
        })
      case 'tools/call':
        return complete(await this.call(params, signal))
      default:
    }
    if (!modern && method === 'initialize') {
      const asked = params.protocolVersion
      return {
        protocolVersion: MCP_LEGACY_VERSIONS.find((version) => version === asked) ?? MCP_LEGACY_VERSIONS[0],
        capabilities,
        serverInfo: this.options.info,
        instructions: this.options.instructions
      }
    }
    if (!modern && method === 'ping') return {}
    throw new RpcError(RPC.methodNotFound, `Method not found: ${method}`)
  }

  private async call(params: JsonObject, signal?: AbortSignal): Promise<JsonObject> {
    const tool = (await this.options.tools()).find((item) => item.name === params.name)
    if (!tool) throw new RpcError(RPC.invalidParams, `Unknown tool: ${String(params.name)}`)
    const args = params.arguments === undefined ? {} : params.arguments
    if (!isObject(args)) throw new RpcError(RPC.invalidParams, 'arguments must be an object')
    const content = (texts: string[], isError: boolean) => ({
      content: texts.map((text) => ({ type: 'text', text })),
      isError
    })
    try {
      return content(await tool.run(args, signal), false)
    } catch (error) {
      if (error instanceof ToolError) return content([error.message], true)
      if (signal?.aborted) return content(['Cancelled'], true)
      this.options.onFailure?.(error)
      return content(['The tool failed. Nothing more is known; try again or ask the person to check Pecie.'], true)
    }
  }
}
