import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import {
  PUBLISHER_KEY_FORMAT,
  PUBLISHER_KEY_FORMAT_VERSION,
  parsePublisherKey,
  publisherKeyFingerprint,
  publisherKeyId,
  verifyPackSignature,
  type PackManifestBase,
  type PackSignatureStatus,
  type PublisherKeyFile
} from '@pecie/pack-contract'
import { UserFacingError } from '@pecie/schemas'
import type { ListPublisherKeysResponse, PublisherKeySummary, ReadPublisherKeyResponse } from '@pecie/schemas'

import { OrganizationPolicyReader } from '../policy/organization-policy'

type StoredKey = PublisherKeyFile & { addedAt: string }

export type TrustedPublisherKey = { keyId: string; name: string; publicKey: Uint8Array; addedAt: string; managed?: boolean }

/** A key file is a few hundred bytes; anything much larger is something else. */
const MAX_KEY_FILE_BYTES = 16 * 1024

/**
 * The publisher keys this person chose to trust, with those the organisation sets for this computer. Pecie ships none,
 * and never takes one from a pack.
 */
export class PublisherKeyStore {
  private readonly file: string

  public constructor(
    appDataDirectory: string,
    public readonly policy = new OrganizationPolicyReader()
  ) {
    this.file = join(appDataDirectory, 'publisher-keys.json')
  }

  public async list(): Promise<ListPublisherKeysResponse> {
    const trusted = new Set((await this.trustedKeys()).map((key) => key.keyId))
    const keys = (await this.allKeys()).map(
      ({ keyId, name, addedAt, managed }): PublisherKeySummary => ({
        keyId,
        name,
        fingerprint: publisherKeyFingerprint(keyId),
        addedAt,
        ...(managed ? { managed } : {}),
        ...(trusted.has(keyId) ? {} : { ignored: true })
      })
    )
    return { keys: keys.sort((a, b) => a.name.localeCompare(b.name)) }
  }

  public async trustedKeys(): Promise<TrustedPublisherKey[]> {
    const { allowOtherPublishers } = await this.policy.read()
    return (await this.allKeys()).filter((key) => key.managed || allowOtherPublishers)
  }

  /** The keys of the organisation first: one of them added by hand too counts once, with the organisation's name. */
  private async allKeys(): Promise<TrustedPublisherKey[]> {
    const { publisherKeys } = await this.policy.read()
    const keys = new Map<string, TrustedPublisherKey>()
    const add = async (file: PublisherKeyFile, details: Pick<TrustedPublisherKey, 'addedAt' | 'managed'>): Promise<void> => {
      const key = parsePublisherKey(file)
      const keyId = key && (await publisherKeyId(key.publicKey))
      if (key && keyId && !keys.has(keyId)) keys.set(keyId, { ...key, keyId, ...details })
    }
    for (const file of publisherKeys) await add(file, { addedAt: '', managed: true })
    for (const stored of await this.readFile()) await add(stored, { addedAt: stored.addedAt })
    return [...keys.values()]
  }

  /** Worked out every time from the keys trusted now, never stored: removing a key takes effect at once. */
  public async verify(manifest: PackManifestBase): Promise<{ status: PackSignatureStatus; key?: TrustedPublisherKey }> {
    const keyId = manifest.signature?.keyId
    const key = keyId && (await this.trustedKeys()).find((entry) => entry.keyId === keyId)
    const status = await verifyPackSignature(manifest, key ? key.publicKey : undefined)
    return key ? { status, key } : { status }
  }

  /** Reads a key file without trusting it yet, so its name and fingerprint can be shown first. */
  public async readKeyFile(path: string): Promise<ReadPublisherKeyResponse> {
    try {
      if ((await stat(path)).size > MAX_KEY_FILE_BYTES) return { status: 'invalid' }
      const file = JSON.parse(await readFile(path, 'utf8')) as PublisherKeyFile
      const key = parsePublisherKey(file)
      if (!key) return { status: 'invalid' }
      const fingerprint = publisherKeyFingerprint(await publisherKeyId(key.publicKey))
      return { status: 'ready', key: { name: key.name, publicKey: file.publicKey, fingerprint } }
    } catch {
      return { status: 'invalid' }
    }
  }

  /** Trusts a key. Adding one that is already there only updates its name. */
  public async add(name: string, publicKey: string): Promise<ListPublisherKeysResponse> {
    if (!(await this.policy.read()).allowOtherPublishers) throw new UserFacingError('policy-publishers')
    const file: PublisherKeyFile = {
      format: PUBLISHER_KEY_FORMAT,
      formatVersion: PUBLISHER_KEY_FORMAT_VERSION,
      name: name.trim(),
      algorithm: 'ed25519',
      publicKey
    }
    if (!parsePublisherKey(file)) throw new Error('Not a usable publisher key.')
    const others = (await this.readFile()).filter((key) => key.publicKey !== publicKey)
    await this.writeFile([...others, { ...file, addedAt: new Date().toISOString() }])
    return this.list()
  }

  public async remove(keyId: string): Promise<ListPublisherKeysResponse> {
    const kept: StoredKey[] = []
    for (const stored of await this.readFile()) {
      const key = parsePublisherKey(stored)
      if (key && (await publisherKeyId(key.publicKey)) !== keyId) kept.push(stored)
    }
    await this.writeFile(kept)
    return this.list()
  }

  private async readFile(): Promise<StoredKey[]> {
    try {
      const { keys } = JSON.parse(await readFile(this.file, 'utf8')) as { keys?: unknown }
      return Array.isArray(keys) ? (keys as StoredKey[]) : []
    } catch {
      // Without a readable list nobody is trusted: packs show as signed with an unknown key.
      return []
    }
  }

  private async writeFile(keys: StoredKey[]): Promise<void> {
    await mkdir(dirname(this.file), { recursive: true })
    const draft = `${this.file}.${randomUUID()}`
    try {
      await writeFile(draft, `${JSON.stringify({ keys }, null, 2)}\n`, 'utf8')
      await rename(draft, this.file)
    } finally {
      await rm(draft, { force: true })
    }
  }
}
