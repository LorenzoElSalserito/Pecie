import { appendFile, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AssistantAccessStore } from './access'
import { announceChange, followChanges } from './changes'
import { assistantLaunch, ownAppImage } from './launch'

let data: string
beforeEach(async () => {
  data = await realpath(await mkdtemp(path.join(tmpdir(), 'pecie-assistants-')))
})
afterEach(() => rm(data, { recursive: true, force: true }))

describe('projects shared with assistants', () => {
  it('shares nothing until it is told to, and nothing when the file cannot be read', async () => {
    const store = new AssistantAccessStore(data)
    expect(await store.list()).toEqual([])
    for (const content of ['{', '[]', '{"projects":3}', '{"projects":[{"projectPath":"/a.pe","access":"all"},null]}']) {
      await writeFile(path.join(data, 'assistants.json'), content)
      expect(await store.list(), content).toEqual([])
    }
  })

  it('keeps every change made at the same time', async () => {
    const store = new AssistantAccessStore(data)
    await Promise.all([store.set('/a.pe', 'read'), store.set('/b.pe', 'write'), store.set('/a.pe', 'write'), store.set('/c.pe', 'read')])
    await store.set('/c.pe', 'off')
    expect(await new AssistantAccessStore(data).list()).toEqual([
      { projectPath: '/a.pe', access: 'write' },
      { projectPath: '/b.pe', access: 'write' }
    ])
  })

  it.skipIf(process.platform === 'win32')('finds a project by its real folder, with the name the app gives it', async () => {
    const store = new AssistantAccessStore(data)
    const [real, link] = [path.join(data, 'novel.pe'), path.join(data, 'link.pe')]
    await mkdir(real)
    await symlink(real, link)
    await store.set(link, 'read')
    expect(await store.find(real)).toEqual({ projectPath: link, access: 'read' })
    expect(await store.find(path.join(data, 'other.pe'))).toBeUndefined()
  })
})

describe('changes the open app follows', () => {
  it('tells only the changes made from now on, and skips lines it cannot read', async () => {
    const seen = vi.fn()
    await mkdir(path.join(data, 'mcp'))
    await announceChange(data, { projectPath: '/old.pe', documentIds: ['x'], textChanged: true })
    const stop = followChanges(data, seen)
    try {
      await appendFile(path.join(data, 'mcp/changes.jsonl'), 'not json\n{"projectPath":3}\n')
      await announceChange(data, { projectPath: '/a.pe', documentIds: ['one', 'two'], textChanged: true })
      await announceChange(data, { projectPath: '/a.pe', documentIds: [], textChanged: false })
      await vi.waitFor(() => expect(seen).toHaveBeenCalledTimes(2))
      expect(seen.mock.calls.flat()).toEqual([
        { projectPath: '/a.pe', documentIds: ['one', 'two'], textChanged: true },
        { projectPath: '/a.pe', documentIds: [], textChanged: false }
      ])
    } finally {
      stop()
    }
  })
})

describe('the server an assistant starts', () => {
  it('is not looked for in the AppImage of another program that started this one', () => {
    const env = { APPDIR: '/tmp/.mount_ab', APPIMAGE: '/home/me/Pecie.AppImage' }
    expect(ownAppImage({ env, execPath: '/tmp/.mount_ab/pecie' })).toBe('/home/me/Pecie.AppImage')
    expect(ownAppImage({ env, execPath: '/opt/pecie/pecie' })).toBeUndefined()
    expect(ownAppImage({ env: {}, execPath: '/opt/pecie/pecie' })).toBeUndefined()
  })

  it.skipIf(process.platform === 'win32')('is found when the temporary folder is a link', async () => {
    await mkdir(path.join(data, 'real'))
    await symlink(path.join(data, 'real'), path.join(data, 'link'))
    const env = { APPDIR: path.join(data, 'link'), APPIMAGE: '/home/me/Pecie.AppImage' }
    expect(ownAppImage({ env, execPath: path.join(data, 'real', 'pecie') })).toBe('/home/me/Pecie.AppImage')
  })

  it('has a path that stays the same after an update', async () => {
    const source = path.join(data, 'app.cjs')
    const options = { source, dataDirectory: data, execPath: '/opt/pecie/pecie' }
    await writeFile(source, 'one')
    const launch = await assistantLaunch(options, '/a.pe')
    expect(launch).toEqual({
      command: '/opt/pecie/pecie',
      args: [path.join(data, 'mcp/pecie-mcp.cjs'), '--project', '/a.pe'],
      env: { ELECTRON_RUN_AS_NODE: '1', PECIE_DATA_DIR: data },
      platform: process.platform
    })
    await writeFile(source, 'two')
    const updated = await assistantLaunch({ ...options, appImage: '/home/me/Pecie.AppImage' }, '/a.pe')
    expect(updated).toMatchObject({ command: '/home/me/Pecie.AppImage', args: [...launch.args, '--no-sandbox'] })
    expect(await readFile(launch.args[0], 'utf8')).toBe('two')
  })
})
