/**
 * The server of the AI assistants, from a finished package: it starts in the app's own runtime, answers in
 * both forms of the protocol, writes a page, finds it again, exports the project and ends when its input closes.
 */

import { mkdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

const VERSION = '2026-07-28'
const META = {
  'io.modelcontextprotocol/protocolVersion': VERSION,
  'io.modelcontextprotocol/clientInfo': { name: 'pecie-certification', version: '1' },
  'io.modelcontextprotocol/clientCapabilities': {}
}
const TOOLS = 13
const LONGEST_MS = 60_000

/** Copies the server out of app.asar as the app does when it starts. For a process with ELECTRON_RUN_AS_NODE. */
export const copyServerCode = (asar, target) => `
  const fs = require('node:fs'), path = require('node:path')
  fs.mkdirSync(path.dirname(${JSON.stringify(target)}), { recursive: true })
  fs.writeFileSync(${JSON.stringify(target)}, fs.readFileSync(path.join(${JSON.stringify(asar)}, 'out/main/mcp/pecie-mcp.cjs')))
`

/** A project small enough to write by hand, shared with assistants, in `homeDirectory`; `seenHome` is its path for the checked process. */
async function prepareProject(homeDirectory, seenHome, seenPath) {
  const project = path.join(homeDirectory, 'smoke.pe')
  const now = '2026-01-01T00:00:00.000Z'
  const files = {
    'manifest.json': {
      format: 'pecie-project', formatVersion: '1.0.0', projectId: 'smoke', title: 'Smoke', createdAt: now, appMinVersion: '0.1.0', historyMode: 'git',
      contentModel: 'markdown', cacheModel: 'sqlite-derived', defaultExportProfile: 'blank-docx', language: 'en-US', privacyMode: 'private',
      embeddedHistory: true, a11yProfile: 'default', platformCreatedOn: 'linux', featureFlags: {},
      schemaUris: Object.fromEntries(['manifest', 'project', 'binder', 'timeline', 'milestones', 'historyRepair'].map((name) => [name, `schemas/${name}.schema.json`]))
    },
    'project.json': {
      title: 'Smoke', author: { name: 'Certification', role: 'writer' }, documentKind: 'blank', defaultLanguage: 'en-US',
      defaultBibliographyStyle: 'apa', projectVisibility: 'private', containsSensitiveData: false
    },
    'binder.json': { rootId: 'root', nodes: [{ id: 'root', type: 'folder', title: 'Smoke', children: [] }] }
  }
  await mkdir(path.join(project, 'docs'), { recursive: true })
  for (const [name, value] of Object.entries(files)) await writeFile(path.join(project, name), JSON.stringify(value))
  // An empty history, where the Timeline keeps its versions.
  for (const folder of ['objects', 'refs/heads']) await mkdir(path.join(project, '.git', folder), { recursive: true })
  await writeFile(path.join(project, '.git/HEAD'), 'ref: refs/heads/main\n')
  await writeFile(path.join(project, '.git/config'), '[core]\n\trepositoryformatversion = 0\n\tbare = false\n')

  const data = path.join(homeDirectory, '.pecie')
  await mkdir(data, { recursive: true })
  const seenProject = seenPath.join(seenHome, 'smoke.pe')
  await writeFile(path.join(data, 'assistants.json'), JSON.stringify({ version: 1, projects: [{ projectPath: seenProject, access: 'write' }] }))
  return seenProject
}

/**
 * @param {object} options
 * @param {string} options.homeDirectory home of the checked process, already holding `.pecie/mcp/pecie-mcp.cjs`
 * @param {string} [options.seenHome] the same folder as the checked process sees it
 * @param {string} options.version the version of the app
 * @param {(args: string[], env: Record<string, string>) => import('node:child_process').ChildProcess} options.start
 *   starts the app's executable with piped input and output
 */
export async function smokeAssistantServer({ homeDirectory, seenHome = homeDirectory, version, start }) {
  const seenPath = seenHome === homeDirectory ? path : path.posix
  const project = await prepareProject(homeDirectory, seenHome, seenPath)
  const data = seenPath.join(seenHome, '.pecie')
  const child = start([seenPath.join(data, 'mcp/pecie-mcp.cjs'), '--project', project], { ELECTRON_RUN_AS_NODE: '1', PECIE_DATA_DIR: data })
  let errors = ''
  child.stderr.on('data', (chunk) => (errors += chunk))
  const ended = new Promise((resolve, reject) => {
    child.once('error', reject)
    child.once('exit', (code, signal) => resolve(signal ?? code))
  })
  const waiting = new Map()
  // Not readline: it also ends a line on characters that JSON allows in a text.
  let received = ''
  child.stdout.setEncoding('utf8').on('data', (chunk) => {
    const lines = `${received}${chunk}`.split('\n')
    received = lines.pop()
    for (const line of lines) {
      const answer = JSON.parse(line)
      waiting.get(answer.id)?.(answer)
    }
  })
  const timer = setTimeout(() => child.kill('SIGKILL'), LONGEST_MS)
  let id = 0
  const ask = async (method, params) => {
    const answer = new Promise((resolve) => waiting.set(++id, resolve))
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`)
    const { result, error } = await Promise.race([
      answer,
      ended.then((how) => ({ error: { message: `the server ended (${how}): ${errors.trim()}` } }))
    ])
    if (!result) throw new Error(`assistant server, ${method}: ${error?.message}`)
    return result
  }
  const call = async (name, args) => {
    const { content, isError } = await ask('tools/call', { name, arguments: args, _meta: META })
    if (isError) throw new Error(`assistant server, ${name}: ${content[0]?.text}\n${errors.trim()}`)
    return JSON.parse(content[0].text)
  }
  try {
    await ask('server/discover', { _meta: META })
    const { tools } = await ask('tools/list', { _meta: META })
    if (tools.length !== TOOLS) throw new Error(`assistant server offers ${tools.length} tools, expected ${TOOLS}`)
    const legacy = await ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'pecie-certification', version: '1' } })
    if (legacy.protocolVersion !== '2025-06-18') throw new Error('assistant server refuses the earlier form of the protocol')
    if (legacy.serverInfo.version !== version) throw new Error(`assistant server says ${legacy.serverInfo.version}, expected ${version}`)
    await call('create_document', { title: 'Written by the check', text: 'The lamplighter counts\u2028the boats.' })
    const { pages } = await call('search_project', { query: 'lamplighter' })
    if (pages.length !== 1) throw new Error('assistant server does not find the page it wrote')
    const { file } = await call('export_project', {})
    if ((await stat(path.join(homeDirectory, 'smoke.pe', file))).size === 0) throw new Error(`assistant server exports an empty ${file}`)
    child.stdin.end()
    const how = await ended
    if (how !== 0) throw new Error(`assistant server ended with ${how}: ${errors.trim()}`)
    return `assistant server ${version} offers ${tools.length} tools, writes a page and finds it, exports ${path.extname(file)}, ends with its input`
  } finally {
    clearTimeout(timer)
    child.kill('SIGKILL')
  }
}
