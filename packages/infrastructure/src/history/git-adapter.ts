import fs from 'node:fs'
import * as git from 'isomorphic-git'

export type GitCommit = {
  hash: string
  authorName: string
  authorEmail: string
  createdAt: string
  subject: string
  body: string
  touchedPaths: string[]
}

export type GitCommitIdentity = {
  name: string
  email: string
}

export class GitAdapter {
  public async init(projectPath: string): Promise<void> {
    await git.init({ fs, dir: projectPath })
  }

  public async addAll(projectPath: string): Promise<void> {
    const status = await git.statusMatrix({ fs, dir: projectPath })
    await Promise.all(
      status.map(([filepath, , workdirStatus]) => {
        if (workdirStatus === 0) {
          return git.remove({ fs, dir: projectPath, filepath })
        }
        return git.add({ fs, dir: projectPath, filepath })
      })
    )
  }

  public async statusPorcelain(projectPath: string): Promise<string> {
    const status = await git.statusMatrix({ fs, dir: projectPath })
    return status
      .filter(([, headStatus, workdirStatus, stageStatus]) => headStatus !== workdirStatus || workdirStatus !== stageStatus)
      .map(([filepath]) => filepath)
      .join('\n')
  }

  public async hasChanges(projectPath: string): Promise<boolean> {
    return (await this.statusPorcelain(projectPath)).length > 0
  }

  public async commit(projectPath: string, message: string, author: GitCommitIdentity, allowEmpty = false): Promise<string> {
    const hasChanges = await this.hasChanges(projectPath)
    if (!hasChanges && !allowEmpty) {
      throw new Error('No changes to commit')
    }
    return git.commit({
      fs,
      dir: projectPath,
      message,
      author,
      committer: author
    })
  }

  public async revParseHead(projectPath: string): Promise<string> {
    return git.resolveRef({ fs, dir: projectPath, ref: 'HEAD' })
  }

  public async showFile(projectPath: string, commitHash: string, relativePath: string): Promise<string> {
    try {
      const { blob } = await git.readBlob({ fs, dir: projectPath, oid: commitHash, filepath: relativePath })
      return Buffer.from(blob).toString('utf8')
    } catch {
      return ''
    }
  }

  public async commitExists(projectPath: string, commitHash: string): Promise<boolean> {
    return git
      .readCommit({ fs, dir: projectPath, oid: commitHash })
      .then(() => true)
      .catch(() => false)
  }

  public async currentBranch(projectPath: string): Promise<string | null> {
    return (await git.currentBranch({ fs, dir: projectPath, fullname: false })) ?? null
  }

  /** Tags with the commit each one points to (annotated tags are followed to their commit). */
  public async listTags(projectPath: string): Promise<Array<{ name: string; hash: string }>> {
    const names = await git.listTags({ fs, dir: projectPath })
    return Promise.all(
      names.map(async (name) => {
        const oid = await git.resolveRef({ fs, dir: projectPath, ref: `refs/tags/${name}` })
        const object = await git.readObject({ fs, dir: projectPath, oid })
        const hash = object.type === 'tag' ? (object.object as { object: string }).object : oid
        return { name, hash }
      })
    )
  }

  public async createTag(projectPath: string, name: string, commitHash: string): Promise<void> {
    await git.tag({ fs, dir: projectPath, ref: name, object: commitHash })
  }

  /** Files that differ between two commits: added, modified or deleted going from `fromRef` to `toRef`. */
  public async changedPaths(
    projectPath: string,
    fromRef: string,
    toRef: string
  ): Promise<Array<{ path: string; change: 'added' | 'modified' | 'deleted' }>> {
    const changes = await git.walk({
      fs,
      dir: projectPath,
      trees: [git.TREE({ ref: fromRef }), git.TREE({ ref: toRef })],
      map: async (filepath, [from, to]) => {
        if (filepath === '.') return undefined
        const [fromType, toType] = await Promise.all([from?.type(), to?.type()])
        if (fromType === 'tree' || toType === 'tree') return undefined
        if (!from) return { path: filepath, change: 'added' as const }
        if (!to) return { path: filepath, change: 'deleted' as const }
        const [fromOid, toOid] = await Promise.all([from.oid(), to.oid()])
        return fromOid === toOid ? undefined : { path: filepath, change: 'modified' as const }
      },
      reduce: async (parent, children) => [...(parent ? [parent] : []), ...children.flat()].filter(Boolean)
    })
    return changes as Array<{ path: string; change: 'added' | 'modified' | 'deleted' }>
  }

  /** Puts the files of a commit in the working folder without moving HEAD, so the next commit records the return. */
  public async restoreTree(projectPath: string, commitHash: string): Promise<void> {
    await git.checkout({ fs, dir: projectPath, ref: commitHash, force: true, noUpdateHead: true })
  }

  public async listFileHistory(projectPath: string, relativePath: string): Promise<string[]> {
    const commits = await git.log({ fs, dir: projectPath, filepath: relativePath, force: true })
    return commits.map((entry) => entry.oid)
  }

  public async log(projectPath: string): Promise<GitCommit[]> {
    const entries = this.orderByAncestry(await git.log({ fs, dir: projectPath }))
    return Promise.all(
      entries.map(async (entry) => {
        const messageParts = entry.commit.message.trimEnd().split('\n')
        const authorTimestamp = entry.commit.author.timestamp
        const authorTimezoneOffset = entry.commit.author.timezoneOffset ?? new Date().getTimezoneOffset()
        return {
          hash: entry.oid,
          authorName: entry.commit.author.name ?? '',
          authorEmail: entry.commit.author.email ?? '',
          createdAt: this.formatGitTimestamp(authorTimestamp, authorTimezoneOffset),
          subject: messageParts[0] ?? '',
          body: messageParts.slice(1).join('\n').trim(),
          touchedPaths: await this.listTouchedPaths(projectPath, entry.oid, entry.commit.parent[0])
        }
      })
    )
  }

  /**
   * Newest first along the parent chain. Commit times have one-second precision, so two saves in
   * the same second would otherwise come back in an arbitrary order.
   */
  private orderByAncestry(entries: git.ReadCommitResult[]): git.ReadCommitResult[] {
    if (entries.length < 2) return entries
    const byOid = new Map(entries.map((entry) => [entry.oid, entry]))
    const parentOids = new Set(entries.flatMap((entry) => entry.commit.parent))
    const tip = entries.find((entry) => !parentOids.has(entry.oid)) ?? entries[0]
    const ordered: git.ReadCommitResult[] = []
    const seen = new Set<string>()
    for (let current: git.ReadCommitResult | undefined = tip; current && !seen.has(current.oid); current = byOid.get(current.commit.parent[0] ?? '')) {
      ordered.push(current)
      seen.add(current.oid)
    }
    return [...ordered, ...entries.filter((entry) => !seen.has(entry.oid))]
  }

  private async listTouchedPaths(projectPath: string, commitHash: string, parentHash?: string): Promise<string[]> {
    const touchedPaths = await git.walk({
      fs,
      dir: projectPath,
      trees: parentHash ? [git.TREE({ ref: parentHash }), git.TREE({ ref: commitHash })] : [git.TREE({ ref: commitHash })],
      map: async (filepath, entries) => {
        if (filepath === '.') {
          return undefined
        }
        const types = await Promise.all(entries.map((entry) => entry?.type()))
        if (types.some((type) => type === 'tree')) {
          return undefined
        }
        const objectIds = await Promise.all(entries.map((entry) => entry?.oid()))
        return new Set(objectIds).size > 1 ? filepath : undefined
      },
      // Keep the entry's own result: dropping it lost every file, so each commit listed no paths.
      reduce: async (parent, children) => [...(parent ? [parent] : []), ...children.flat()].filter(Boolean)
    })
    return touchedPaths
  }

  private formatGitTimestamp(timestamp: number | undefined, timezoneOffset: number): string {
    const date = new Date((timestamp ?? Math.floor(Date.now() / 1000)) * 1000)
    const offsetMs = timezoneOffset * 60 * 1000
    const localDate = new Date(date.getTime() - offsetMs)
    const sign = timezoneOffset <= 0 ? '+' : '-'
    const absoluteOffset = Math.abs(timezoneOffset)
    const hours = String(Math.floor(absoluteOffset / 60)).padStart(2, '0')
    const minutes = String(absoluteOffset % 60).padStart(2, '0')
    return `${localDate.toISOString().replace('Z', '')}${sign}${hours}:${minutes}`
  }
}
