import assert from 'node:assert/strict'
import childProcess from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { syncBuiltinESMExports } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { afterEach, mock, test } from 'node:test'

import { extractArchive } from '../scripts/ensure-pandoc-runtime.mjs'

const platformDescriptor = Object.getOwnPropertyDescriptor(process, 'platform')
const systemRoot = process.env.SystemRoot
const zip = Buffer.from(
  'UEsDBBQAAAAIAFJciF0OisImFQAAABMAAAAZAAAAcGFuZG9jLTMuOS4wLjIvcGFuZG9jLmV4ZfONYkjLrCgpLUrVLUjMS8lP5uUCAFBLAQIUAxQAAAAIAFJciF0OisImFQAAABMAAAAZAAAAAAAAAAAAAACAAQAAAABwYW5kb2MtMy45LjAuMi9wYW5kb2MuZXhlUEsFBgAAAAABAAEARwAAAEwAAAAAAA==',
  'base64'
)

afterEach(() => {
  mock.restoreAll()
  syncBuiltinESMExports()
  Object.defineProperty(process, 'platform', platformDescriptor)
  if (systemRoot === undefined) delete process.env.SystemRoot
  else process.env.SystemRoot = systemRoot
})

function mockSpawn(implementation) {
  const mocked = mock.method(childProcess, 'spawnSync', implementation)
  syncBuiltinESMExports()
  return mocked
}

test('Windows estrae ZIP con tar di sistema e percorsi letterali, senza PowerShell', async () => {
  Object.defineProperty(process, 'platform', { value: 'win32' })
  process.env.SystemRoot = 'E:\\Windows'
  const spawn = mockSpawn(() => ({ status: 0 }))
  const archive = 'D:\\build [work]\\$archive & data.zip'
  const output = 'D:\\build [work]\\$output & data'

  await extractArchive(archive, 'zip', output)

  assert.equal(spawn.mock.callCount(), 1)
  const [command, args, options] = spawn.mock.calls[0].arguments
  assert.equal(command, 'E:\\Windows\\System32\\tar.exe')
  assert.deepEqual(args, ['-xf', archive, '-C', output])
  assert.equal(options.shell, undefined)
})

test('un errore di estrazione Windows interrompe bootstrap', async () => {
  Object.defineProperty(process, 'platform', { value: 'win32' })
  mockSpawn(() => ({ status: 2 }))
  await assert.rejects(extractArchive('broken.zip', 'zip', 'output'), /Command failed:/)
})

test('un estrattore mancante conserva errore originale', async () => {
  const failure = Object.assign(new Error('spawn tar ENOENT'), { code: 'ENOENT' })
  mockSpawn(() => ({ status: null, error: failure }))
  await assert.rejects(extractArchive('archive.tar.gz', 'tar.gz', 'output'), (error) => error === failure)
})

test('formati non supportati non avviano processi', async () => {
  const spawn = mockSpawn(() => ({ status: 0 }))
  await assert.rejects(extractArchive('archive.rar', 'rar', 'output'), /Unsupported archive type: rar/)
  assert.equal(spawn.mock.callCount(), 0)
})

test('estrazione ZIP reale conserva nome e contenuto con percorsi complessi', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pecie-pandoc-zip-'))
  const archive = path.join(root, 'archive [literal] $name & data.zip')
  const output = path.join(root, 'output [literal] $name & data')
  try {
    await writeFile(archive, zip)
    await mkdir(output)
    await extractArchive(archive, 'zip', output)
    assert.deepEqual(await readFile(path.join(output, 'pandoc-3.9.0.2', 'pandoc.exe')), Buffer.from('MZ\0fixture-pandoc\r\n'))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('uno ZIP corrotto fallisce durante estrazione', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pecie-pandoc-broken-'))
  try {
    const archive = path.join(root, 'broken.zip')
    await writeFile(archive, 'not a zip')
    await assert.rejects(extractArchive(archive, 'zip', root), /Command failed:/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
