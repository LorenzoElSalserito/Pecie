import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { areAssistantsAllowed, OrganizationPolicyReader, isPackAllowed, organizationPolicyFile } from './organization-policy'

let folder: string
let file: string
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'pecie-policy-'))
  file = join(folder, 'policy.json')
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const rules = (extra: Record<string, unknown> = {}): string =>
  JSON.stringify({ format: 'pecie-policy', formatVersion: 1, organization: 'Example University', ...extra })
const statusOf = async (text: string): Promise<string> => {
  await writeFile(file, text)
  return (await new OrganizationPolicyReader(file).read()).status
}

describe('organisation policy', () => {
  it('changes nothing without a file', async () => {
    for (const reader of [new OrganizationPolicyReader(), new OrganizationPolicyReader(file)])
      expect(await reader.summary()).toEqual({
        status: 'none',
        organization: '',
        templatePacks: 'any',
        plugins: 'any',
        allowOtherPublishers: true
      })
  })

  it('reads the rules, and sees a change at once', async () => {
    const reader = new OrganizationPolicyReader(file)
    await writeFile(file, `\uFEFF${rules({ templatePacks: 'verified' })}`)
    expect(await reader.summary()).toEqual({
      status: 'active',
      organization: 'Example University',
      templatePacks: 'verified',
      plugins: 'any',
      allowOtherPublishers: true
    })
    await writeFile(file, rules({ plugins: 'none', allowOtherPublishers: false }))
    expect(await reader.summary()).toMatchObject({ templatePacks: 'any', plugins: 'none', allowOtherPublishers: false })
  })

  it('takes the strictest rules when the file cannot be used', async () => {
    await writeFile(file, '{')
    expect(await new OrganizationPolicyReader(file).read()).toEqual({
      status: 'unreadable',
      organization: '',
      templatePacks: 'verified',
      plugins: 'none',
      allowOtherPublishers: false,
      publisherKeys: []
    })
    for (const wrong of [
      rules({ formatVersion: 2 }),
      rules({ format: 'other' }),
      rules({ organization: '' }),
      rules({ plugin: 'none' }),
      rules({ plugins: 'signed' }),
      rules({ templatePacks: 'none' }),
      rules({ allowOtherPublishers: 'no' }),
      rules({ publisherKeys: [{ name: 'x' }] }),
      '[]',
      ' '.repeat(300 * 1024)
    ])
      expect(await statusOf(wrong), wrong.slice(0, 120)).toBe('unreadable')
    expect((await new OrganizationPolicyReader(folder).read()).status).toBe('unreadable')
  })

  it('keeps AI assistants out when told so, or when the file cannot be used', async () => {
    const allowed = async (text: string): Promise<boolean> => {
      await writeFile(file, text)
      return areAssistantsAllowed(await new OrganizationPolicyReader(file).read())
    }
    expect(areAssistantsAllowed(await new OrganizationPolicyReader().read())).toBe(true)
    expect(await allowed(rules())).toBe(true)
    expect(await allowed(rules({ assistants: 'any' }))).toBe(true)
    expect(await allowed(rules({ assistants: 'none' }))).toBe(false)
    expect(await allowed(rules({ assistants: 'read' }))).toBe(false)
  })

  it.skipIf(process.platform === 'win32')('refuses a file that others than root can change', async () => {
    await writeFile(file, rules())
    await chmod(file, 0o666)
    expect((await new OrganizationPolicyReader(file, true).read()).status).toBe('unreadable')
  })

  it('looks where only administrators can write', () => {
    expect(organizationPolicyFile('linux', {})).toBe('/etc/pecie/policy.json')
    expect(organizationPolicyFile('darwin', {})).toBe('/Library/Application Support/Pecie/policy.json')
    expect(organizationPolicyFile('win32', { ProgramFiles: 'D:\\Programs' })).toBe('D:\\Programs\\Pecie\\policy.json')
  })

  it('allows packs by their signature', () => {
    expect(isPackAllowed('any', undefined)).toBe(true)
    expect(isPackAllowed('verified', 'verified')).toBe(true)
    for (const status of ['unsigned', 'unknown-key', 'invalid', undefined] as const)
      expect(isPackAllowed('verified', status)).toBe(false)
    expect(isPackAllowed('none', 'verified')).toBe(false)
  })
})
