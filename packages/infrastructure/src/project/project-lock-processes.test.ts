import { fork, spawnSync, type ChildProcess } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterAll, beforeAll, expect, it } from 'vitest'

const ROUNDS = 100
const PROJECT = '/work/novel.pe'

/** Takes three turns each time it is told to, and says whether anybody else was working meanwhile. */
const WORKER = `
  import { rmSync, writeFileSync } from 'node:fs'
  import { ProjectLock } from ${JSON.stringify(path.join(__dirname, 'project-lock.ts'))}
  const [, , locks, inside] = process.argv
  const lock = new ProjectLock(locks)
  const pause = () => new Promise((resolve) => setTimeout(resolve, 2))
  process.on('message', async () => {
    let together = false
    const work = async () => {
      try {
        writeFileSync(inside, '', { flag: 'wx' })
      } catch {
        together = true
        return pause()
      }
      await pause()
      rmSync(inside, { force: true })
    }
    await Promise.all([1, 2, 3].map(() => lock.run('${PROJECT}', work)))
    process.send(together)
  })
  process.send('ready')
`

let folder: string
let workers: ChildProcess[] = []
const said = (worker: ChildProcess): Promise<unknown> => new Promise((resolve) => worker.once('message', resolve))

beforeAll(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'pecie-lock-processes-'))
  const { build } = createRequire(createRequire(import.meta.url).resolve('vite/package.json'))('esbuild')
  const script = path.join(folder, 'worker.cjs')
  await build({ stdin: { contents: WORKER, resolveDir: __dirname }, bundle: true, platform: 'node', format: 'cjs', outfile: script })
  workers = [1, 2, 3].map(() => fork(script, [path.join(folder, 'locks'), path.join(folder, 'inside')], { execArgv: [] }))
  await Promise.all(workers.map(said))
})
afterAll(async () => {
  for (const worker of workers) worker.kill()
  await rm(folder, { recursive: true, force: true })
})

// In one process the race does not show: the files of a turn left behind must be fought over by others.
it('lets one process at a time take over the turn of one that ended', { timeout: 60_000 }, async () => {
  const locks = path.join(folder, 'locks')
  const turn = path.join(locks, `${createHash('sha256').update(PROJECT).digest('hex').slice(0, 32)}.lock`)
  const ended = spawnSync(process.execPath, ['-e', '']).pid
  let together = 0
  for (let round = 0; round < ROUNDS; round += 1) {
    await mkdir(turn, { recursive: true })
    await writeFile(path.join(turn, `${ended}-left`), '')
    const answers = Promise.all(workers.map(said))
    for (const worker of workers) worker.send('go')
    together += (await answers).filter(Boolean).length
  }
  expect(together).toBe(0)
  expect(await readdir(locks)).toEqual([])
})
