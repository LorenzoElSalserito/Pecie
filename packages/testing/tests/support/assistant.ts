import { spawn } from 'node:child_process'

const META = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientInfo': { name: 'pecie-e2e', version: '1' },
  'io.modelcontextprotocol/clientCapabilities': {}
}

type Answer = { id?: number; result?: { tools?: { name: string }[]; content?: { text: string }[]; isError?: boolean }; error?: { message: string } }

export type Assistant = {
  tools: () => Promise<string[]>
  /** The text blocks of the answer; throws what the tool refuses. */
  call: (name: string, args?: Record<string, unknown>) => Promise<string[]>
  /** Closes the input as an assistant does and waits for the server to end. */
  close: () => Promise<number | null>
  exited: Promise<number | null>
  stderr: () => string
}

/** Starts the server from the configuration Pecie gives, with no more of this environment than a desktop app has. */
export function startAssistant({ command, args, env }: { command: string; args: string[]; env: Record<string, string> }): Assistant {
  const { PATH, HOME, TMPDIR } = process.env
  const child = spawn(command, args, { env: { PATH, HOME, ...(TMPDIR ? { TMPDIR } : {}), ...env }, stdio: ['pipe', 'pipe', 'pipe'] })
  const waiting = new Map<number, (answer: Answer) => void>()
  let stderr = ''
  let nextId = 1
  child.stderr.on('data', (chunk) => (stderr += String(chunk)))
  // Not readline: it also cuts at the line separators a text can hold.
  let rest = ''
  child.stdout.setEncoding('utf8').on('data', (added: string) => {
    const lines = (rest + added).split('\n')
    rest = lines.pop() ?? ''
    for (const line of lines) {
      const answer = JSON.parse(line) as Answer
      waiting.get(answer.id ?? 0)?.(answer)
    }
  })
  const exited = new Promise<number | null>((resolve) => child.on('exit', resolve))

  const send = async (method: string, params: Record<string, unknown> = {}): Promise<NonNullable<Answer['result']>> => {
    const id = nextId++
    const answer = new Promise<Answer>((resolve) => waiting.set(id, resolve))
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params: { ...params, _meta: META } })}\n`)
    const { result, error } = await Promise.race([
      answer,
      exited.then((code): Answer => ({ error: { message: `The server ended (${code}): ${stderr}` } }))
    ])
    if (!result) throw new Error(error?.message)
    return result
  }
  return {
    exited,
    stderr: () => stderr,
    tools: async () => ((await send('tools/list')).tools ?? []).map(({ name }) => name),
    call: async (name, callArgs = {}) => {
      const { content = [], isError } = await send('tools/call', { name, arguments: callArgs })
      const text = content.map((block) => block.text)
      if (isError) throw new Error(text.join('\n'))
      return text
    },
    close: () => {
      child.stdin.end()
      return exited
    }
  }
}
