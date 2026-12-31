import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readdir, rm, symlink, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ProjectLock } from './project-lock'

let folder: string
beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'pecie-lock-'))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

describe('ProjectLock', () => {
  it('lets one writer at a time on a project, whatever process it is in', async () => {
    // Two locks on the same folder are what the app and an assistant's server are to each other.
    const [app, server] = [new ProjectLock(folder), new ProjectLock(folder)]
    const order: string[] = []
    const write = (lock: ProjectLock, name: string, project = '/work/novel.pe'): Promise<void> =>
      lock.run(project, async () => {
        order.push(`${name} starts`)
        await pause(30)
        order.push(`${name} ends`)
      })
    await Promise.all([write(app, 'app'), pause(5).then(() => write(server, 'server'))])
    expect(order).toEqual(['app starts', 'app ends', 'server starts', 'server ends'])
    expect(await readdir(folder)).toEqual([])
  })

  it('does not hold back other projects', async () => {
    const lock = new ProjectLock(folder)
    await lock.run('/work/novel.pe', () => new ProjectLock(folder).run('/work/essay.pe', async () => undefined))
  })

  it.skipIf(process.platform === 'win32')('knows a project by its real folder', async () => {
    await mkdir(path.join(folder, 'novel.pe'))
    await symlink(path.join(folder, 'novel.pe'), path.join(folder, 'link.pe'))
    const lock = new ProjectLock(path.join(folder, 'locks'))
    await lock.run(path.join(folder, 'novel.pe'), async () => {
      const [taken] = await readdir(path.join(folder, 'locks'))
      await lock.run(path.join(folder, 'link.pe'), async () => expect(await readdir(path.join(folder, 'locks'))).toEqual([taken]))
    })
  })

  it('lets a write that is part of another go on, and gives the turn back after a failure', async () => {
    const lock = new ProjectLock(folder)
    const service = lock.guard(
      {
        save: async ({ projectPath }: { projectPath: string }): Promise<string> => `saved, ${await service.record(projectPath)}`,
        record: async (projectPath: string): Promise<string> => {
          if (projectPath === 'broken.pe') throw new Error('no')
          return 'recorded'
        }
      },
      ['save', 'record']
    )
    expect(await service.save({ projectPath: 'novel.pe' })).toBe('saved, recorded')
    await expect(service.save({ projectPath: 'broken.pe' })).rejects.toThrow('no')
    expect(await readdir(folder)).toEqual([])
  })

  /** A turn left behind by a process that ended without giving it back. */
  const abandon = async (project: string): Promise<void> => {
    const ended = spawn(process.execPath, ['-e', ''])
    await new Promise((resolve) => ended.on('exit', resolve))
    let turn = ''
    await new ProjectLock(folder).run(project, async () => {
      turn = path.join(folder, (await readdir(folder))[0])
    })
    await mkdir(turn)
    await writeFile(path.join(turn, `${ended.pid}-left`), '')
  }

  it('takes over from a process that ended without giving the turn back, one at a time', async () => {
    await abandon('novel.pe')
    let working = 0
    let most = 0
    const contenders = Array.from({ length: 8 }, () => new ProjectLock(folder))
    await Promise.all(
      contenders.map((lock) =>
        lock.run('novel.pe', async () => {
          most = Math.max(most, (working += 1))
          await pause(5)
          working -= 1
        })
      )
    )
    expect(most).toBe(1)
    expect(await readdir(folder)).toEqual([])
  })

  it('runs the calls of one process without waiting between them, and lets another one in', async () => {
    const [app, server] = [new ProjectLock(folder), new ProjectLock(folder)]
    const order: string[] = []
    const started = performance.now()
    const calls = Array.from({ length: 200 }, (_, index) => app.run('novel.pe', async () => void order.push(`app ${index}`)))
    await Promise.all(calls)
    // Before, each of them waited for the file of the one before.
    expect(performance.now() - started).toBeLessThan(1_000)
    expect(order).toEqual(Array.from({ length: 200 }, (_, index) => `app ${index}`))

    order.length = 0
    const long = Array.from({ length: 30 }, () => app.run('novel.pe', async () => (await pause(20), void order.push('app'))))
    await pause(5)
    await server.run('novel.pe', async () => void order.push('server'))
    await Promise.all(long)
    expect(order.indexOf('server')).toBeLessThan(25)
  })

  it('does not run what is no longer wanted when its turn comes', async () => {
    const lock = new ProjectLock(folder)
    const request = new AbortController()
    const work = vi.fn(async () => undefined)
    const first = lock.run('novel.pe', () => pause(30))
    const second = lock.run('novel.pe', work, request.signal)
    request.abort()
    await first
    await expect(second).rejects.toThrow()
    expect(work).not.toHaveBeenCalled()
    expect(await lock.run('novel.pe', async () => 'next')).toBe('next')
  })

  it('says that the project is busy instead of waiting for ever', async () => {
    let release = (): void => undefined
    const other = new ProjectLock(folder).run('novel.pe', () => new Promise<void>((resolve) => (release = resolve)))
    await vi.waitFor(async () => expect(await readdir(folder)).toHaveLength(1))
    const real = performance.now.bind(performance)
    const start = real()
    // Thirty seconds of waiting in a third of a second; the holder shows a sign of life every five.
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => start + (real() - start) * 100)
    const [turn] = await readdir(folder)
    const alive = setInterval(async () => {
      const [name] = await readdir(path.join(folder, turn)).catch(() => [])
      if (name) await utimes(path.join(folder, turn, name), new Date(), new Date()).catch(() => undefined)
    }, 20)
    try {
      await expect(new ProjectLock(folder).run('novel.pe', async () => 'mine')).rejects.toMatchObject({ code: 'project-busy' })
    } finally {
      clock.mockRestore()
      clearInterval(alive)
      release()
      await other
    }
  })
})
