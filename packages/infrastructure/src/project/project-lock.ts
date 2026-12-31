import { AsyncLocalStorage } from 'node:async_hooks'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readdir, realpath, rm, rmdir, stat, utimes, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { UserFacingError } from '@pecie/schemas'

const RETRY_MS = 25
const HEARTBEAT_MS = 5_000
/** A turn nobody refreshed while another process waited this long was left behind. */
const ABANDONED_MS = 20_000
const LONGEST_WAIT_MS = 30_000
/** Calls in a row keep the turn; after this long the other process gets a chance. */
const LONGEST_GROUP_MS = 250

/** The methods of `ProjectService` that must not run while the other process writes. */
export const PROJECT_TURNS = [
  'openProject',
  'loadDocument',
  'refreshProject',
  'loadDocuments',
  'updateDocumentMetadata',
  'saveDocument',
  'diffDocument',
  'restoreDocument',
  'restoreSelection',
  'addBinderNode',
  'moveBinderNode',
  'deleteBinderNode',
  'absorbBinderNode',
  'importImageAsset',
  'archiveProject',
  'deleteProject'
] as const

/** The methods of `HistoryService` that must not run while the other process writes. */
export const HISTORY_TURNS = [
  'initialize',
  'initializeRepository',
  'listTimeline',
  'createCheckpoint',
  'createMilestone',
  'repairTimeline',
  // These four write the Timeline again when it does not hold the version asked for.
  'diffDocument',
  'previewRestoreDocument',
  'readHistoricalDocument',
  'readHistoricalBodySelection',
  'guidedReset',
  'commitRestore'
] as const

/** The methods of `CitationService` that must not run while the other process writes. */
export const CITATION_TURNS = ['saveProfile', 'setDefaultProfile'] as const

/** The methods of `ResearchService` that must not run while the other process reads. */
export const RESEARCH_TURNS = ['createResearchNote'] as const

type OnProject = string | { projectPath: string }
type Guarded<Name extends string> = Record<Name, (project: never) => Promise<unknown>>

/** The calls of this process on one project, and the turn they share while they follow each other. */
type Line = { last: Promise<unknown>; waiting: number; turn?: { giveBack: () => Promise<void>; since: number } }

/**
 * One at a time on a project. Pecie and the server it offers to assistants are two processes that
 * read the binder, change it and write it back: without turns, one would undo the other or read a
 * file half written.
 *
 * Inside a process the calls wait in memory. Between processes the turn is a folder with one file,
 * whose name says who holds it: making the folder succeeds for one alone, and only the holder, or
 * who found that very file abandoned, can remove it.
 */
export class ProjectLock {
  /** The projects the running call already holds: a save records a version, which asks for a turn too. */
  private readonly held = new AsyncLocalStorage<readonly string[]>()
  private readonly lines = new Map<string, Line>()
  private readonly lookups = new Map<string, Promise<string>>()

  public constructor(private readonly folder: string) {}

  /** Runs `work` in its turn. Aborted while it waits, it does not run. */
  public async run<T>(projectPath: string, work: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    const project = await this.realPathOf(projectPath)
    const held = this.held.getStore() ?? []
    if (held.includes(project)) return work()

    const line = this.lines.get(project) ?? { last: Promise.resolve(), waiting: 0 }
    this.lines.set(project, line)
    line.waiting += 1
    const deadline = performance.now() + LONGEST_WAIT_MS
    const result = line.last.then(async () => {
      signal?.throwIfAborted()
      line.turn ??= await this.take(project, deadline, signal)
      return this.held.run([...held, project], work)
    })
    line.last = result.then(
      () => this.next(line),
      () => this.next(line)
    )
    // Given back before the answer: who asked may count on the other process going on.
    await line.last
    return result
  }

  /** Makes `methods` of `service` wait for their turn on the project they are asked about. */
  public guard<Name extends string, Service extends Guarded<Name>>(service: Service, methods: readonly Name[]): Service {
    for (const name of methods) {
      const method = service[name].bind(service) as (project: OnProject) => Promise<unknown>
      Object.assign(service, {
        [name]: (project: OnProject) =>
          this.run(typeof project === 'string' ? project : project.projectPath, () => method(project))
      })
    }
    return service
  }

  /** Calls on one project share the answer: with one each, the disk could answer the second call first. */
  private realPathOf(projectPath: string): Promise<string> {
    const lookup =
      this.lookups.get(projectPath) ??
      realpath(projectPath)
        .catch(() => path.resolve(projectPath))
        .finally(() => this.lookups.delete(projectPath))
    this.lookups.set(projectPath, lookup)
    return lookup
  }

  /** After a call: the turn goes to the next one of this process, or back. */
  private async next(line: Line): Promise<void> {
    line.waiting -= 1
    const { turn } = line
    if (!turn || (line.waiting > 0 && performance.now() - turn.since < LONGEST_GROUP_MS)) return
    line.turn = undefined
    await turn.giveBack()
    if (line.waiting > 0) await pause(2 * RETRY_MS)
  }

  private async take(project: string, deadline: number, signal?: AbortSignal): Promise<Line['turn']> {
    const folder = path.join(this.folder, `${createHash('sha256').update(project).digest('hex').slice(0, 32)}.lock`)
    const mine = path.join(folder, `${process.pid}-${randomUUID()}`)
    await mkdir(this.folder, { recursive: true })
    let seen = { holder: '', refreshed: 0, since: performance.now() }
    while (!(await claim(folder, mine))) {
      signal?.throwIfAborted()
      const now = performance.now()
      const holder = await holderOf(folder)
      if (holder.name !== seen.holder || holder.refreshed !== seen.refreshed) seen = { holder: holder.name, refreshed: holder.refreshed, since: now }
      if (now - seen.since > ABANDONED_MS || isGone(holder.name)) {
        await leave(folder, path.join(folder, holder.name))
        continue
      }
      if (now > deadline) throw new UserFacingError('project-busy')
      await pause(RETRY_MS)
    }
    const heartbeat = setInterval(() => void utimes(mine, new Date(), new Date()).catch(() => undefined), HEARTBEAT_MS)
    heartbeat.unref()
    return {
      since: performance.now(),
      giveBack: async () => {
        clearInterval(heartbeat)
        await leave(folder, mine)
      }
    }
  }
}

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

async function claim(folder: string, mine: string): Promise<boolean> {
  try {
    await mkdir(folder)
    await writeFile(mine, '')
    // Who takes over an abandoned turn can remove this folder and make its own before the name is
    // written: the last of the two to write sees both names, and steps back.
    if ((await readdir(folder)).length === 1) return true
    await leave(folder, mine)
    return false
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException
    // Taken; or, before the name was written, removed by who found the folder empty for too long.
    if (code === 'EEXIST' || code === 'ENOENT') return false
    // Windows says this of a folder that is being removed.
    if (process.platform === 'win32' && code === 'EPERM') return false
    throw error
  }
}

/** Who holds the turn; no name in the instant between making the folder and writing in it. */
async function holderOf(folder: string): Promise<{ name: string; refreshed: number }> {
  const [name = ''] = await readdir(folder).catch(() => [])
  const refreshed = name ? await stat(path.join(folder, name)).then(({ mtimeMs }) => mtimeMs, () => 0) : 0
  return { name, refreshed }
}

/** Removes one holder's file, and the folder if nobody else is in it. What cannot be removed counts as abandoned later. */
async function leave(folder: string, file: string): Promise<void> {
  if (file !== folder) await rm(file, { force: true }).catch(() => undefined)
  await rmdir(folder).catch(() => undefined)
}

/** Whether the process that took the turn ended without giving it back. */
function isGone(holder: string): boolean {
  const owner = Number.parseInt(holder, 10)
  if (!owner) return false
  try {
    process.kill(owner, 0)
    return false
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ESRCH'
  }
}
