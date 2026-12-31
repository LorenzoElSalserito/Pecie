import { slugify } from '@pecie/domain'
import type { AssistantLaunch, AssistantProject } from '@pecie/schemas'

export type AssistantFormat = 'claude' | 'codex' | 'json'

type NamedProject = Pick<AssistantProject, 'projectPath' | 'title'>

const slugOf = (title: string): string => slugify(title).slice(0, 40).replace(/-$/, '')

/** Six characters that tell one path from another (FNV-1a). */
function pathMark(path: string): string {
  let hash = 0x811c9dc5
  for (let index = 0; index < path.length; index += 1) hash = Math.imul(hash ^ path.charCodeAt(index), 0x01000193) >>> 0
  return hash.toString(36).padStart(7, '0').slice(-6)
}

/**
 * Name of the server in the assistant: one per project, with the characters every assistant accepts.
 * A second server with the same name would take the place of the first, so a project whose title says
 * nothing in those characters, or is also the title of one of `others`, is told by its path too.
 */
export function assistantServerName({ projectPath, title }: NamedProject, others: readonly NamedProject[] = []): string {
  const slug = slugOf(title)
  const shared = others.some((project) => project.projectPath !== projectPath && slugOf(project.title) === slug)
  return ['pecie', slug, slug && !shared ? '' : pathMark(projectPath)].filter(Boolean).join('-')
}

/** One word of a terminal command. */
function shellWord(word: string, platform: string): string {
  if (/^[\w@%+=:,./-]+$/.test(word)) return word
  if (platform !== 'win32') return `'${word.replace(/'/g, `'\\''`)}'`
  // Windows paths never contain a double quote. A backslash before the closing one would escape it,
  // and PowerShell reads `$` and the backtick inside double quotes.
  const path = word.replace(/\\+$/, '$&$&')
  return /[$`]/.test(path) ? `'${path.replace(/'/g, "''")}'` : `"${path}"`
}

/** The configuration that lets an assistant start the server of one project, ready to paste. */
export function assistantConfig(format: AssistantFormat, name: string, { command, args, env, platform }: AssistantLaunch): string {
  if (format === 'claude') {
    const variables = Object.entries(env).flatMap(([key, value]) => ['-e', `${key}=${value}`])
    return ['claude', 'mcp', 'add', '--scope', 'user', name, ...variables, '--', command, ...args]
      .map((word) => shellWord(word, platform))
      .join(' ')
  }
  if (format === 'codex') {
    // A TOML basic string is written like a JSON one.
    const pairs = Object.entries(env).map(([key, value]) => `${key} = ${JSON.stringify(value)}`)
    return [
      `[mcp_servers.${name}]`,
      `command = ${JSON.stringify(command)}`,
      `args = [${args.map((arg) => JSON.stringify(arg)).join(', ')}]`,
      `env = { ${pairs.join(', ')} }`
    ].join('\n')
  }
  return JSON.stringify({ mcpServers: { [name]: { command, args, env } } }, null, 2)
}
