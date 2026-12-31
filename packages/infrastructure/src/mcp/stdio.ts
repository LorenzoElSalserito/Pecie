/**
 * The stdio transport of MCP: one JSON message per line, answers on the
 * output, nothing else there. Requests run one after the other. A cancelled
 * one gets no answer: waiting for its turn it never starts, at work its signal
 * stops it.
 */
import type { Readable, Writable } from 'node:stream'
import { StringDecoder } from 'node:string_decoder'
import { errorResponse, RPC, type McpResponse, type McpServer } from './protocol'

/** A line longer than this is not a request of these tools: it is dropped while it arrives. */
const MAX_LINE_LENGTH = 32 * 1024 * 1024
/** What the work left has when the input ends: clients stop the process after two seconds. */
const CLOSE_GRACE_MS = 1_000

interface StdioOptions {
  input: Readable
  output: Writable
  server: McpServer
  /** Asked before each message: false stops the server without an answer. */
  allowed: () => Promise<boolean>
  /** The process has to end now. */
  quit: AbortSignal
}

/**
 * The lines of the input, null for one too long. They end with "\n" alone:
 * readline also ends them on U+2028 and U+2029, which JSON allows in a text.
 */
function readLines(input: Readable, onLine: (line: string | null) => void, onEnd: () => void): void {
  const decoder = new StringDecoder('utf8')
  let line: string | null = ''
  const add = (text: string) => {
    if (line !== null) line = line.length + text.length > MAX_LINE_LENGTH ? null : line + text
  }
  input.on('data', (chunk: Buffer) => {
    const [rest = '', ...next] = decoder.write(chunk).split('\n')
    add(rest)
    for (const text of next) {
      onLine(line)
      line = ''
      add(text)
    }
  })
  input.on('end', () => {
    onLine(line)
    onEnd()
  })
}

/** Serves until the input ends (`closed`) or access is refused (`refused`). */
export function serveStdio({ input, output, server, allowed, quit }: StdioOptions): Promise<'closed' | 'refused'> {
  return new Promise((resolve) => {
    /** The requests without an answer, each with what stops it. */
    const waiting = new Map<unknown, AbortController>()
    let queue = Promise.resolve()
    let ended = false
    let refused = false

    const send = (response: McpResponse) => {
      output.write(`${JSON.stringify(response)}\n`)
    }
    const stop = () => {
      ended = true
      for (const request of waiting.values()) request.abort()
    }
    const close = () => void queue.then(() => resolve('closed'))

    const answer = async (message: unknown, id: unknown, { signal }: AbortController) => {
      if (refused || ended) return
      if (!(await allowed())) {
        refused = true
        resolve('refused')
        return
      }
      const response = signal.aborted ? null : await server.handle(message, signal)
      waiting.delete(id)
      if (response && !signal.aborted) send(response)
    }

    const read = (line: string | null) => {
      if (refused || line?.trim() === '') return
      let message: unknown
      try {
        if (line === null) throw new Error('too long')
        message = JSON.parse(line)
      } catch {
        queue = queue.then(async () => {
          if (!refused && !ended && (await allowed())) send(errorResponse(undefined, RPC.parse, 'Parse error'))
        })
        return
      }
      const { id, method, params } = (message ?? {}) as { id?: unknown; method?: unknown; params?: { requestId?: unknown } }
      if (method === 'notifications/cancelled') {
        // Read at once, not in turn: the request it names may still be waiting.
        waiting.get(params?.requestId)?.abort()
        return
      }
      const request = new AbortController()
      if (typeof id === 'string' || typeof id === 'number') waiting.set(id, request)
      queue = queue.then(() => answer(message, id, request))
    }

    readLines(input, read, () => {
      // Who asked gets the answer, but a long export does not keep the server alive once the assistant left.
      setTimeout(stop, CLOSE_GRACE_MS).unref()
      close()
    })
    quit.addEventListener('abort', () => {
      stop()
      close()
    })
  })
}
