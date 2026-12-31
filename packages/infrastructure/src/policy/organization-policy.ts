import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'

import { parsePublisherKey, type PackSignatureStatus, type PublisherKeyFile } from '@pecie/pack-contract'
import type { OrganizationPolicySummary } from '@pecie/schemas'

/** What the people who manage this computer decided for everyone who uses Pecie on it. */
export type OrganizationPolicy = OrganizationPolicySummary & {
  publisherKeys: PublisherKeyFile[]
  /** There only when AI assistants are kept out. */
  assistants?: 'none'
}

export const POLICY_FORMAT = 'pecie-policy'
export const POLICY_FORMAT_VERSION = 1

const MAX_POLICY_BYTES = 256 * 1024
const FIELDS = new Set([
  'format',
  'formatVersion',
  'organization',
  'templatePacks',
  'plugins',
  'allowOtherPublishers',
  'publisherKeys',
  'assistants'
])

const NO_POLICY: OrganizationPolicy = {
  status: 'none',
  organization: '',
  templatePacks: 'any',
  plugins: 'any',
  allowOtherPublishers: true,
  publisherKeys: []
}

/** A file that is there but cannot be used means rules were wanted: a typing mistake must not switch them off. */
const UNREADABLE_POLICY: OrganizationPolicy = {
  status: 'unreadable',
  organization: '',
  templatePacks: 'verified',
  plugins: 'none',
  allowOtherPublishers: false,
  publisherKeys: []
}

/** The policy file of this computer, in a folder only its administrators can write to. */
export function organizationPolicyFile(platform: NodeJS.Platform, env: NodeJS.ProcessEnv): string {
  if (platform === 'win32') return path.win32.join(env.ProgramFiles ?? 'C:\\Program Files', 'Pecie', 'policy.json')
  if (platform === 'darwin') return '/Library/Application Support/Pecie/policy.json'
  return '/etc/pecie/policy.json'
}

/** Reads the content of a policy file; undefined when any part of it is not understood. */
export function parseOrganizationPolicy(value: unknown): OrganizationPolicy | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined
  const file = value as Record<string, unknown>
  if (file.format !== POLICY_FORMAT || file.formatVersion !== POLICY_FORMAT_VERSION) return undefined
  if (Object.keys(file).some((field) => !FIELDS.has(field))) return undefined

  const { organization, templatePacks = 'any', plugins = 'any', allowOtherPublishers = true, publisherKeys = [], assistants = 'any' } = file
  if (typeof organization !== 'string' || !/^[^\s\p{C}][^\p{C}]{0,119}$/u.test(organization)) return undefined
  if (templatePacks !== 'any' && templatePacks !== 'verified') return undefined
  if (plugins !== 'any' && plugins !== 'verified' && plugins !== 'none') return undefined
  if (typeof allowOtherPublishers !== 'boolean') return undefined
  if (assistants !== 'any' && assistants !== 'none') return undefined
  if (!Array.isArray(publisherKeys) || !publisherKeys.every((key) => parsePublisherKey(key))) return undefined
  return {
    status: 'active',
    organization: organization.trim(),
    templatePacks,
    plugins,
    allowOtherPublishers,
    publisherKeys: publisherKeys as PublisherKeyFile[],
    ...(assistants === 'none' ? { assistants } : {})
  }
}

/** Reads the organisation's rules at every use, so a change to them counts at once. */
export class OrganizationPolicyReader {
  public constructor(
    private readonly file?: string,
    /** Whether the file must belong to root and be closed to everyone else, where the system has such owners. */
    private readonly requireRootOwner = false
  ) {}

  public async read(): Promise<OrganizationPolicy> {
    if (!this.file) return NO_POLICY
    try {
      const details = await stat(this.file)
      if (!details.isFile() || details.size > MAX_POLICY_BYTES) return UNREADABLE_POLICY
      if (this.requireRootOwner && (details.uid !== 0 || (details.mode & 0o022) !== 0)) return UNREADABLE_POLICY
      const text = (await readFile(this.file, 'utf8')).replace(/^\uFEFF/, '')
      return parseOrganizationPolicy(JSON.parse(text)) ?? UNREADABLE_POLICY
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      return code === 'ENOENT' || code === 'ENOTDIR' ? NO_POLICY : UNREADABLE_POLICY
    }
  }

  public async summary(): Promise<OrganizationPolicySummary> {
    const { status, organization, templatePacks, plugins, allowOtherPublishers } = await this.read()
    return { status, organization, templatePacks, plugins, allowOtherPublishers }
  }
}

/** Whether the rules let AI assistants use the projects a person shares with them. */
export function areAssistantsAllowed({ status, assistants }: OrganizationPolicy): boolean {
  return status !== 'unreadable' && assistants !== 'none'
}

/** Whether the rules let a pack with this signature be used. */
export function isPackAllowed(rule: 'any' | 'verified' | 'none', signature: PackSignatureStatus | undefined): boolean {
  return rule === 'any' || (rule === 'verified' && signature === 'verified')
}
