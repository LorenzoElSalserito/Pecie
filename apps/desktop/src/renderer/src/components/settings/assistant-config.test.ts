import { describe, expect, it } from 'vitest'

import { assistantConfig, assistantServerName } from './assistant-config'

const launch = {
  command: '/opt/Pecie App/pecie',
  args: ['/home/ada/.pecie/mcp/pecie-mcp.cjs', '--project', "/home/ada/L'isola.pe"],
  env: { ELECTRON_RUN_AS_NODE: '1', PECIE_DATA_DIR: '/home/ada/.pecie' },
  platform: 'linux'
}

describe('assistantServerName', () => {
  it('says which project it is, in characters every assistant accepts', () => {
    expect(assistantServerName({ projectPath: '/a.pe', title: 'L’isola è vicina' })).toBe('pecie-l-isola-e-vicina')
  })

  it('tells apart projects with the same title or without usable letters', () => {
    const [one, two, greek] = [
      { projectPath: '/one/novel.pe', title: 'Novel' },
      { projectPath: '/two/novel.pe', title: 'novel' },
      { projectPath: '/greek.pe', title: 'Νησί' }
    ]
    const names = [one, two, greek].map((project) => assistantServerName(project, [one, two, greek]))
    expect(new Set(names).size).toBe(3)
    for (const name of names) expect(name).toMatch(/^pecie(-novel)?-[a-z0-9]{6}$/)
    expect(assistantServerName(one, [one])).toBe('pecie-novel')
  })
})

describe('assistantConfig', () => {
  it('writes a command the shell reads as it is', () => {
    expect(assistantConfig('claude', 'pecie-isola', launch)).toBe(
      "claude mcp add --scope user pecie-isola -e ELECTRON_RUN_AS_NODE=1 -e PECIE_DATA_DIR=/home/ada/.pecie -- '/opt/Pecie App/pecie' /home/ada/.pecie/mcp/pecie-mcp.cjs --project '/home/ada/L'\\''isola.pe'"
    )
    const windows = { ...launch, command: 'C:\\Program Files\\Pecie\\pecie.exe', args: ['C:\\$work\\n.pe'], platform: 'win32' }
    expect(assistantConfig('claude', 'p', windows)).toContain(`-- "C:\\Program Files\\Pecie\\pecie.exe" 'C:\\$work\\n.pe'`)
  })

  it('writes the lines Codex and the other assistants read', () => {
    expect(assistantConfig('codex', 'pecie-isola', launch).split('\n')).toEqual([
      '[mcp_servers.pecie-isola]',
      'command = "/opt/Pecie App/pecie"',
      `args = ["/home/ada/.pecie/mcp/pecie-mcp.cjs", "--project", "/home/ada/L'isola.pe"]`,
      'env = { ELECTRON_RUN_AS_NODE = "1", PECIE_DATA_DIR = "/home/ada/.pecie" }'
    ])
    const { command, args, env } = launch
    expect(JSON.parse(assistantConfig('json', 'pecie-isola', launch))).toEqual({ mcpServers: { 'pecie-isola': { command, args, env } } })
  })
})
