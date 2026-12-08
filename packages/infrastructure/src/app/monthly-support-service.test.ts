import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { AppSettingsService } from './app-settings-service'
import { MonthlySupportService } from './monthly-support-service'

const roots: string[] = []
async function fixture() {
  const root = await mkdtemp(path.join(tmpdir(), 'pecie-monthly-support-'))
  roots.push(root)
  const statePath = path.join(root, 'monthly-support.json')
  const service = (date: Date) => new MonthlySupportService(root, () => date)
  const seed = (lastMonth: string) => writeFile(statePath, JSON.stringify({ schemaVersion: 1, lastMonth }))
  return { root, statePath, service, seed }
}
afterEach(async () => { await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true }))) })

describe('monthly support reminder', () => {
  it('keeps installation month quiet, including restarts', async () => {
    const f = await fixture()
    expect(await f.service(new Date(2026, 11, 1)).claim()).toEqual({ show: false })
    expect(await f.service(new Date(2026, 11, 31)).claim()).toEqual({ show: false })
    expect(JSON.parse(await readFile(f.statePath, 'utf8'))).toEqual({ schemaVersion: 1, lastMonth: '2026-12' })
  })

  it('shows on January 1 after installation on December 31, then only once', async () => {
    const f = await fixture()
    expect(await f.service(new Date(2026, 11, 31, 23, 59)).claim()).toEqual({ show: false })
    const january = f.service(new Date(2027, 0, 1, 0, 1))
    expect(await january.claim()).toEqual({ show: true })
    expect(await january.claim()).toEqual({ show: false })
    expect(await f.service(new Date(2027, 0, 2)).claim()).toEqual({ show: false })
  })

  it('uses local calendar rather than UTC boundaries', async () => {
    const f = await fixture()
    await f.service(new Date(2026, 10, 30, 23, 59)).initialize()
    expect(await f.service(new Date(2026, 11, 1, 0, 1)).claim()).toEqual({ show: true })
  })

  it('allows exactly one of concurrent requests', async () => {
    const f = await fixture()
    await f.seed('2026-11')
    const service = f.service(new Date(2026, 11, 8))
    const results = await Promise.all(Array.from({ length: 10 }, () => service.claim()))
    expect(results.filter((result) => result.show)).toHaveLength(1)
  })

  it('does not interrupt a session spanning midnight; next launch shows it', async () => {
    const f = await fixture()
    let now = new Date(2026, 11, 31)
    const service = new MonthlySupportService(f.root, () => now)
    await service.initialize()
    now = new Date(2027, 0, 1)
    expect(await service.claim()).toEqual({ show: false })
    expect(await f.service(now).claim()).toEqual({ show: true })
  })

  it('skips missed months without a backlog', async () => {
    const f = await fixture()
    await f.seed('2025-03')
    const service = f.service(new Date(2026, 11, 8))
    expect(await service.claim()).toEqual({ show: true })
    expect(await service.claim()).toEqual({ show: false })
    expect(JSON.parse(await readFile(f.statePath, 'utf8')).lastMonth).toBe('2026-12')
  })

  it('does not reissue reminders on clock rollback', async () => {
    const f = await fixture()
    await f.seed('2027-01')
    expect(await f.service(new Date(2026, 11, 8)).claim()).toEqual({ show: false })
    expect(JSON.parse(await readFile(f.statePath, 'utf8')).lastMonth).toBe('2027-01')
    expect(await f.service(new Date(2027, 1, 1)).claim()).toEqual({ show: true })
  })

  it.each(['{broken', '{}', 'null', '{"schemaVersion":2,"lastMonth":"2026-11"}', '{"schemaVersion":1,"lastMonth":"2026-13"}'])(
    'recovers damaged state without an immediate appeal: %s', async (content) => {
      const f = await fixture()
      await writeFile(f.statePath, content)
      expect(await f.service(new Date(2026, 11, 8)).claim()).toEqual({ show: false })
    }
  )

  it('rejects storage failure without granting a display', async () => {
    const f = await fixture()
    await f.seed('2026-11')
    const service = f.service(new Date(2026, 11, 8))
    await service.initialize()
    const blocker = `${f.statePath}.tmp`
    const { mkdir } = await import('node:fs/promises')
    await mkdir(blocker)
    await expect(service.claim()).rejects.toThrow()
    expect(JSON.parse(await readFile(f.statePath, 'utf8')).lastMonth).toBe('2026-11')
    await rm(blocker, { recursive: true })
    expect(await service.claim()).toEqual({ show: true })
  })

  it('defers until author setup and preserves state across settings saves and bootstraps', async () => {
    const f = await fixture()
    await f.seed('2020-01')
    const settings = new AppSettingsService(f.root, path.join(f.root, 'documents'), 'it-IT')
    const bootstrap = await settings.bootstrap()
    expect(await settings.claimMonthlySupport()).toEqual({ show: false })
    await settings.saveSettings({ settings: {
      ...bootstrap.settings,
      authorProfile: { ...bootstrap.settings.authorProfile, name: 'Author' }
    } })
    expect(await settings.claimMonthlySupport()).toEqual({ show: true })
    await settings.bootstrap()
    await settings.saveSettings({ settings: { ...bootstrap.settings, authorProfile: { ...bootstrap.settings.authorProfile, name: 'Author' } } })
    expect(await settings.claimMonthlySupport()).toEqual({ show: false })
  })
})
