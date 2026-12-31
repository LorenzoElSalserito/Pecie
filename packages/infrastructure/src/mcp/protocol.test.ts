import { PassThrough } from 'node:stream'

import { describe, expect, it, vi } from 'vitest'

import { McpServer, ToolError, type McpTool } from './protocol'
import { serveStdio } from './stdio'

const META = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientInfo': { name: 'test', version: '1' },
  'io.modelcontextprotocol/clientCapabilities': {}
}
const INFO = { name: 'pecie', title: 'Pecie', version: '9.9.9' }

function makeTool(name: string, run: McpTool['run']): McpTool {
  return {
    name,
    title: name,
    description: name,
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run
  }
}

function makeServer(onFailure = vi.fn()) {
  const tools = [
    makeTool('echo', async (args) => [JSON.stringify(args)]),
    makeTool('refuse', async () => {
      throw new ToolError('No such page')
    }),
    makeTool('crash', async () => {
      throw new Error('/home/person/secret')
    })
  ]
  return { onFailure, server: new McpServer({ info: INFO, instructions: 'Pages', tools: () => tools, onFailure }) }
}

const request = (method: string, params: Record<string, unknown> = {}, id: unknown = 1) => ({ jsonrpc: '2.0', id, method, params })
const modern = (method: string, params: Record<string, unknown> = {}, id: unknown = 1) => request(method, { ...params, _meta: META }, id)

describe('MCP 2026-07-28', () => {
  it('describes itself to server/discover', async () => {
    const { server } = makeServer()
    expect(await server.handle(modern('server/discover', {}, 'd-1'))).toEqual({
      jsonrpc: '2.0',
      id: 'd-1',
      result: {
        resultType: 'complete',
        supportedVersions: ['2026-07-28'],
        capabilities: { tools: { listChanged: false } },
        instructions: 'Pages',
        ttlMs: 60_000,
        cacheScope: 'private',
        _meta: { 'io.modelcontextprotocol/serverInfo': INFO }
      }
    })
  })

  it('lists and calls tools with no handshake, in a fixed order', async () => {
    const { server } = makeServer()
    const list = (await server.handle(modern('tools/list'))) as unknown as { result: { tools: { name: string }[] } }
    expect(list.result.tools.map((tool) => tool.name)).toEqual(['echo', 'refuse', 'crash'])
    expect(list.result).toMatchObject({ resultType: 'complete', ttlMs: 60_000, cacheScope: 'private' })
    expect(await server.handle(modern('tools/call', { name: 'echo', arguments: { a: 1 } }))).toMatchObject({
      result: { resultType: 'complete', isError: false, content: [{ type: 'text', text: '{"a":1}' }] }
    })
  })

  it('rejects a request without the metadata every request needs', async () => {
    const { server } = makeServer()
    expect(await server.handle(request('tools/list'))).toMatchObject({ error: { code: -32602 } })
    expect(await server.handle(request('server/discover'))).toMatchObject({ error: { code: -32602 } })
    const noCapabilities = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28' }
    expect(await server.handle(request('tools/list', { _meta: noCapabilities }))).toMatchObject({ error: { code: -32602 } })
  })

  it('names the version it speaks when asked for another', async () => {
    const { server } = makeServer()
    const _meta = { ...META, 'io.modelcontextprotocol/protocolVersion': '2030-01-01' }
    expect(await server.handle(request('server/discover', { _meta }))).toMatchObject({
      error: { code: -32022, data: { supported: ['2026-07-28'], requested: '2030-01-01' } }
    })
  })

  it('no longer has initialize, ping or methods it does not offer', async () => {
    const { server } = makeServer()
    for (const method of ['initialize', 'ping', 'resources/list', 'toString']) {
      expect(await server.handle(modern(method))).toMatchObject({ error: { code: -32601 } })
    }
  })

  it('tells the assistant what it can correct, and keeps the rest for the log', async () => {
    const { server, onFailure } = makeServer()
    expect(await server.handle(modern('tools/call', { name: 'refuse' }))).toMatchObject({
      result: { isError: true, content: [{ text: 'No such page' }] }
    })
    const crash = JSON.stringify(await server.handle(modern('tools/call', { name: 'crash' })))
    expect(crash).toContain('"isError":true')
    expect(crash).not.toContain('/home/person')
    expect(onFailure).toHaveBeenCalledOnce()
    expect(await server.handle(modern('tools/call', { name: 'nope' }))).toMatchObject({ error: { code: -32602 } })
  })

  it('answers malformed messages and stays silent on notifications', async () => {
    const { server } = makeServer()
    for (const message of [null, 3, [], {}, { jsonrpc: '1.0', id: 1, method: 'x' }]) {
      expect(await server.handle(message)).toMatchObject({ error: { code: -32600 } })
    }
    const unnamed = await server.handle({ jsonrpc: '2.0', id: null, method: 'tools/list' })
    expect(unnamed).toMatchObject({ error: { code: -32600 } })
    expect(unnamed).not.toHaveProperty('id')
    expect(await server.handle({ jsonrpc: '2.0', id: 1.5, method: 'tools/list' })).toMatchObject({ error: { code: -32600 } })
    expect(await server.handle({ jsonrpc: '2.0', method: 'notifications/initialized' })).toBeNull()
  })
})

describe('MCP for assistants that still open with initialize', () => {
  it.each(['2025-11-25', '2025-06-18'])('speaks %s after the handshake', async (version) => {
    const { server } = makeServer()
    const opened = await server.handle(request('initialize', { protocolVersion: version, capabilities: {}, clientInfo: { name: 'c', version: '1' } }))
    expect(opened).toMatchObject({ result: { protocolVersion: version, serverInfo: INFO, capabilities: { tools: { listChanged: false } } } })
    const list = (await server.handle(request('tools/list'))) as { result: Record<string, unknown> }
    expect(Object.keys(list.result)).toEqual(['tools'])
    expect(await server.handle(request('ping'))).toEqual({ jsonrpc: '2.0', id: 1, result: {} })
    expect(await server.handle(request('tools/call', { name: 'echo', arguments: {} }))).toMatchObject({ result: { isError: false } })
  })

  it('offers the newest of the older versions to an unknown one', async () => {
    const { server } = makeServer()
    expect(await server.handle(request('initialize', { protocolVersion: '2024-11-05' }))).toMatchObject({
      result: { protocolVersion: '2025-11-25' }
    })
  })
})

describe('stdio', () => {
  function connect(allowed: () => Promise<boolean> = async () => true, tools?: McpTool[]) {
    const input = new PassThrough()
    const output = new PassThrough()
    const server = tools ? new McpServer({ info: INFO, instructions: '', tools: () => tools }) : makeServer().server
    const quit = new AbortController()
    const end = serveStdio({ input, output, server, allowed, quit: quit.signal })
    let received = ''
    output.on('data', (chunk) => (received += String(chunk)))
    return {
      end,
      send: (message: unknown) => input.write(`${typeof message === 'string' ? message : JSON.stringify(message)}\n`),
      sendBytes: (bytes: Buffer) => input.write(bytes),
      close: () => input.end(),
      quit: () => quit.abort(),
      answers: () => received.split('\n').filter(Boolean).map((line) => JSON.parse(line) as { id: unknown; error?: { code: number } })
    }
  }

  it('answers one line per request, in order, and ends with its input', async () => {
    const wire = connect()
    wire.send(modern('server/discover', {}, 1))
    wire.send('')
    wire.send('{not json')
    wire.send(modern('tools/call', { name: 'echo', arguments: { text: 'a\nb' } }, 2))
    wire.close()
    expect(await wire.end).toBe('closed')
    expect(wire.answers().map(({ id, error }) => [id, error?.code])).toEqual([[1, undefined], [undefined, -32700], [2, undefined]])
  })

  it('reads whole lines, whatever pieces they arrive in and whatever their text holds', async () => {
    const wire = connect()
    const text = 'città\u2028second\u2029third'
    const bytes = Buffer.from(`${JSON.stringify(modern('tools/call', { name: 'echo', arguments: { text } }, 1))}\r\n`)
    // In the middle of the two bytes of the accented letter.
    const middle = bytes.indexOf(Buffer.from('à')) + 1
    wire.sendBytes(bytes.subarray(0, middle))
    wire.sendBytes(bytes.subarray(middle))
    wire.close()
    await wire.end
    expect(wire.answers()).toMatchObject([{ id: 1, result: { content: [{ text: JSON.stringify({ text }) }] } }])
  })

  it('never answers a cancelled request', async () => {
    let release = () => {}
    const slow = makeTool('slow', () => new Promise((resolve) => (release = () => resolve(['late']))))
    const wire = connect(undefined, [slow, makeTool('quick', async () => ['now'])])
    wire.send(modern('tools/call', { name: 'slow' }, 'a'))
    wire.send(modern('tools/call', { name: 'quick' }, 'b'))
    wire.send(modern('tools/call', { name: 'quick' }, 'c'))
    await new Promise((resolve) => setTimeout(resolve, 20))
    wire.send({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 'a' } })
    wire.send({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 'b' } })
    await new Promise((resolve) => setTimeout(resolve, 20))
    release()
    wire.close()
    await wire.end
    expect(wire.answers().map(({ id }) => id)).toEqual(['c'])
  })

  it('stops the work of a cancelled request, and what is left when the assistant goes away', async () => {
    const stopped: string[] = []
    const long = makeTool(
      'long',
      ({ name }, signal) =>
        new Promise((_resolve, reject) =>
          signal?.addEventListener('abort', () => {
            stopped.push(String(name))
            reject(signal.reason)
          })
        )
    )
    const wire = connect(undefined, [long])
    wire.send(modern('tools/call', { name: 'long', arguments: { name: 'cancelled' } }, 1))
    await new Promise((resolve) => setTimeout(resolve, 20))
    wire.send({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 1 } })
    await vi.waitFor(() => expect(stopped).toEqual(['cancelled']))
    wire.send(modern('tools/call', { name: 'long', arguments: { name: 'left' } }, 2))
    const leaving = performance.now()
    wire.close()
    expect(await wire.end).toBe('closed')
    // Clients kill a server two seconds after they close its input.
    expect(performance.now() - leaving).toBeLessThan(1_800)
    expect(stopped).toEqual(['cancelled', 'left'])

    const told = connect(undefined, [long])
    told.send(modern('tools/call', { name: 'long', arguments: { name: 'told' } }, 1))
    await new Promise((resolve) => setTimeout(resolve, 20))
    told.quit()
    expect(await told.end).toBe('closed')
    expect(stopped).toEqual(['cancelled', 'left', 'told'])
    expect([...wire.answers(), ...told.answers()]).toEqual([])
  })

  it('stops without a word when access is taken away', async () => {
    let shared = true
    const wire = connect(async () => shared)
    wire.send(modern('server/discover', {}, 1))
    await vi.waitFor(() => expect(wire.answers()).toHaveLength(1))
    shared = false
    wire.send(modern('tools/list', {}, 2))
    expect(await wire.end).toBe('refused')
    expect(wire.answers()).toHaveLength(1)
  })
})
