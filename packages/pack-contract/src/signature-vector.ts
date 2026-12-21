import type { TemplatePackManifest } from './manifest'
import type { PublisherKeyFile } from './signature'

/**
 * A fixed signed pack description, for whoever signs packs and whoever checks them to test against the same
 * bytes. The private key was discarded: nothing else can be signed with it.
 */
export const SIGNATURE_VECTOR_KEY: PublisherKeyFile = {
  format: 'pecie-publisher-key',
  formatVersion: 1,
  name: 'Example University',
  algorithm: 'ed25519',
  publicKey: '12ao6Aqx5tBw5UXa3VRhSWIPE4EkFcysOTy8oP6Neeo='
}

export const SIGNATURE_VECTOR_MANIFEST: TemplatePackManifest = {
  format: 'pecie-template-pack',
  formatVersion: 1,
  id: 'org.example.signed',
  version: '1.0.0',
  title: 'Università – modello “A”',
  publisher: {
    name: 'Example University'
  },
  license: 'MIT',
  compatibility: {
    pecie: '>=0.2.17'
  },
  assets: [
    {
      path: 'styles/page.css',
      kind: 'theme',
      sha256: 'a06fd750de7374983daf40016564b1fb6f2168ed2c5742ccf69912e8574803c0',
      size: 8
    }
  ],
  signature: {
    algorithm: 'ed25519',
    keyId: 'e40b9200792b675f67e1d8559981f3e9b69089cefc77a0fd42bddb79522edb07',
    value: 'XXehH1qoOqaXuLWH1pI+xZ4B6AwmVveLKuxwJ0HKmOgHrQp6aC/S79LhcQil/9h9E/7XT3MGB6ypvaaMlCFtAQ=='
  }
}

/** What `canonicalPackManifestBytes` gives for the manifest above, before the UTF-8 encoding. */
export const SIGNATURE_VECTOR_CANONICAL =
  '{"assets":[{"kind":"theme","path":"styles/page.css","sha256":"a06fd750de7374983daf40016564b1fb6f2168ed2c5742ccf69912e8574803c0","size":8}],"compatibility":{"pecie":">=0.2.17"},"format":"pecie-template-pack","formatVersion":1,"id":"org.example.signed","license":"MIT","publisher":{"name":"Example University"},"title":"Università – modello “A”","version":"1.0.0"}'
