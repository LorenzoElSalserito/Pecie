import { Collector, isObject, type Json } from './collector'
import {
  BINDING_SOURCES,
  BLOCK_KINDS,
  DOCUMENT_KINDS,
  IMAGE_FITS,
  PACK_ASSET_KINDS,
  PACK_FORMAT,
  PACK_FORMAT_VERSION,
  PAGE_MASTER_ROLES,
  RESERVED_TEXT_STYLE_IDS,
  RESERVED_TEXT_STYLE_PREFIXES,
  RULE_CONDITION_KINDS,
  TEXT_ALIGNMENTS,
  TEXT_STYLE_KINDS,
  ZONE_LAYOUTS,
  type TemplatePackManifest
} from './manifest'
import {
  PLUGIN_ASSET_KINDS,
  PLUGIN_HOOKS,
  PLUGIN_PACK_FORMAT,
  PLUGIN_PACK_FORMAT_VERSION,
  PLUGIN_PERMISSIONS,
  type PluginPackManifest
} from './plugin-manifest'
import { parseRange, parseVersion } from './semver'
import { isSignatureValue } from './signature'

/** Stable codes: readers show their own translated text for each one. */
export const PACK_ISSUE_CODES = [
  'not-an-object',
  'wrong-format',
  'unsupported-format-version',
  'missing-field',
  'wrong-type',
  'invalid-id',
  'invalid-version',
  'invalid-range',
  'invalid-license',
  'invalid-hash',
  'invalid-signature',
  'unsafe-path',
  'duplicate-path',
  'duplicate-id',
  'unknown-value',
  'unknown-reference',
  'out-of-page',
  'negative-size',
  'font-not-a-font-asset',
  'missing-file',
  'size-mismatch',
  'hash-mismatch',
  'undeclared-file',
  'not-an-archive',
  'archive-too-large',
  'not-a-regular-file',
  'missing-manifest',
  'invalid-json'
] as const
export type PackIssueCode = (typeof PACK_ISSUE_CODES)[number]

export interface PackIssue {
  code: PackIssueCode
  /** Where the problem is, as a JSON pointer into the manifest or a file path. */
  path: string
  /** The offending value or the expected one, when it helps to say it. */
  detail?: string
}

const PACK_ID = /^[a-z][a-z0-9-]*(\.[a-z0-9][a-z0-9-]*)+$/
const SHA256 = /^[0-9a-f]{64}$/
const SPDX = /^(LicenseRef-[A-Za-z0-9.-]+|[A-Za-z0-9][A-Za-z0-9.+-]*)$/

const COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
/** Also the name of a style in Word and LibreOffice, which take no control characters, commas or semicolons there. */
const TEXT_STYLE_NAME = /^[^\s\p{C},;][^\p{C},;]{0,59}$/u
const FONT_FAMILY = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,79}$/u

/** A path inside a pack: relative, forward slashes, no `.` or `..` segments, nothing outside the pack. */
export function isSafePackPath(path: string): boolean {
  if (path.length === 0 || path.length > 512) return false
  if (path.startsWith('/') || path.includes('\\') || /^[A-Za-z]:/.test(path) || path.includes('\0'))
    return false
  return path.split('/').every((segment) => segment !== '' && segment !== '.' && segment !== '..')
}

function checkBlockLook(check: Collector, block: Json, path: string): void {
  const frame = check.object(block, 'frame', path, true)
  if (frame) {
    const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((key) =>
      check.number(frame, key, `${path}/frame`)
    )
    if ([x, y].some((value) => value !== undefined && value < 0))
      check.add('negative-size', `${path}/frame`)
    else if ([width, height].some((value) => value !== undefined && value <= 0))
      check.add('negative-size', `${path}/frame`)
  }
  const style = check.object(block, 'style', path, true)
  if (!style) return
  const stylePath = `${path}/style`
  check.matching(style, 'fontFamily', stylePath, FONT_FAMILY)
  for (const key of ['color', 'background', 'borderColor'])
    check.matching(style, key, stylePath, COLOR)
  check.range(style, 'fontSize', stylePath, 1, 400)
  check.range(style, 'fontWeight', stylePath, 100, 900)
  check.range(style, 'lineHeight', stylePath, 0.5, 5)
  check.range(style, 'borderWidth', stylePath, 0, 50)
  check.range(style, 'spaceBefore', stylePath, 0, 1000)
  check.boolean(style, 'italic', stylePath)
  check.oneOf(check.string(style, 'align', stylePath, true), TEXT_ALIGNMENTS, `${stylePath}/align`)
  check.oneOf(check.string(style, 'fit', stylePath, true), IMAGE_FITS, `${stylePath}/fit`)
}

const PARAGRAPH_LOOK = [
  'lineHeight',
  'align',
  'spaceBefore',
  'spaceAfter',
  'indentLeft',
  'indentRight',
  'indentFirstLine',
  'keepWithNext',
  'keepTogether',
  'borderTop',
  'borderBottom'
]

function checkTextStyles(check: Collector, value: Json): void {
  const ids = new Set<string>()
  const names = new Set<string>()
  const paragraphIds = new Set<string>()
  const following: [string, string][] = []
  for (const [style, path] of check.objects(value, 'textStyles', '', true)) {
    const id = check.id(style, path, ids)
    if (
      id !== undefined &&
      ((RESERVED_TEXT_STYLE_IDS as readonly string[]).includes(id) ||
        RESERVED_TEXT_STYLE_PREFIXES.some((prefix) => id.startsWith(prefix)))
    )
      check.add('invalid-id', `${path}/id`, id)
    const name = check.string(style, 'name', path)
    if (name !== undefined) {
      if (!TEXT_STYLE_NAME.test(name)) check.add('unknown-value', `${path}/name`, name)
      if (names.has(name.toLowerCase())) check.add('duplicate-id', `${path}/name`, name)
      names.add(name.toLowerCase())
    }
    const kind = check.string(style, 'kind', path)
    check.oneOf(kind, TEXT_STYLE_KINDS, `${path}/kind`)
    if (kind === 'paragraph' && id !== undefined) paragraphIds.add(id)
    const next = check.string(style, 'next', path, true)
    if (next !== undefined) {
      if (kind === 'text') check.add('unknown-value', `${path}/next`, 'paragraph')
      else following.push([next, `${path}/next`])
    }
    const look = check.object(style, 'look', path, true)
    if (!look) continue
    const lookPath = `${path}/look`
    check.matching(look, 'fontFamily', lookPath, FONT_FAMILY)
    check.matching(look, 'color', lookPath, COLOR)
    check.matching(look, 'background', lookPath, COLOR)
    check.range(look, 'fontSize', lookPath, 1, 400)
    check.range(look, 'fontWeight', lookPath, 100, 900)
    check.boolean(look, 'italic', lookPath)
    check.boolean(look, 'uppercase', lookPath)
    check.range(look, 'lineHeight', lookPath, 0.5, 5)
    check.oneOf(check.string(look, 'align', lookPath, true), TEXT_ALIGNMENTS, `${lookPath}/align`)
    for (const key of ['spaceBefore', 'spaceAfter', 'indentLeft', 'indentRight'])
      check.range(look, key, lookPath, 0, 500)
    check.range(look, 'indentFirstLine', lookPath, -500, 500)
    check.range(look, 'letterSpacing', lookPath, -20, 100)
    check.boolean(look, 'keepWithNext', lookPath)
    check.boolean(look, 'keepTogether', lookPath)
    for (const side of ['borderTop', 'borderBottom']) {
      const border = check.object(look, side, lookPath, true)
      if (!border) continue
      check.number(border, 'width', `${lookPath}/${side}`)
      check.range(border, 'width', `${lookPath}/${side}`, 0, 50)
      check.matching(border, 'color', `${lookPath}/${side}`, COLOR)
    }
    if (kind === 'text') {
      for (const key of PARAGRAPH_LOOK)
        if (look[key] !== undefined) check.add('unknown-value', `${lookPath}/${key}`, 'paragraph')
    }
  }
  for (const [next, path] of following)
    if (!paragraphIds.has(next)) check.add('unknown-reference', path, next)
}

function checkDocumentKinds(check: Collector, value: Json): void {
  const kinds = check.array(value, 'documentKinds', '', true)
  if (kinds?.length === 0) check.add('missing-field', '/documentKinds/0')
  kinds?.forEach((kind, index) => {
    const path = `/documentKinds/${index}`
    if (typeof kind !== 'string') check.add('wrong-type', path, 'string')
    else if (kinds.indexOf(kind) !== index) check.add('duplicate-id', path, kind)
    else check.oneOf(kind, DOCUMENT_KINDS, path)
  })
}

/**
 * The checks every pack shares: who it is, what it works with, its file list and the form of its signature.
 * Returns the kind of each file by path.
 */
function checkPackBase(
  check: Collector,
  value: Json,
  expected: { format: string; formatVersion: number; assetKinds: readonly string[] }
): Map<string, string> {
  const format = check.string(value, 'format', '')
  if (format !== undefined && format !== expected.format) check.add('wrong-format', '/format', format)
  const formatVersion = check.number(value, 'formatVersion', '')
  if (formatVersion !== undefined && formatVersion !== expected.formatVersion) {
    check.add('unsupported-format-version', '/formatVersion', String(formatVersion))
  }

  const id = check.string(value, 'id', '')
  if (id !== undefined && !PACK_ID.test(id)) check.add('invalid-id', '/id', id)
  const version = check.string(value, 'version', '')
  if (version !== undefined && !parseVersion(version))
    check.add('invalid-version', '/version', version)
  check.string(value, 'title', '')
  check.string(value, 'description', '', true)
  const publisher = check.object(value, 'publisher', '')
  if (publisher) {
    check.string(publisher, 'name', '/publisher')
    check.string(publisher, 'url', '/publisher', true)
  }
  const license = check.string(value, 'license', '')
  if (license !== undefined && !SPDX.test(license))
    check.add('invalid-license', '/license', license)
  const compatibility = check.object(value, 'compatibility', '')
  if (compatibility) {
    const range = check.string(compatibility, 'pecie', '/compatibility')
    if (range !== undefined && !parseRange(range))
      check.add('invalid-range', '/compatibility/pecie', range)
  }

  // Assets: safe, unique paths with a known kind, a hash and a size.
  const assetKinds = new Map<string, string>()
  for (const [asset, path] of check.objects(value, 'assets', '')) {
    const assetPath = check.string(asset, 'path', path)
    if (assetPath !== undefined) {
      if (!isSafePackPath(assetPath)) check.add('unsafe-path', `${path}/path`, assetPath)
      else if (assetPath === 'pack.json') check.add('unsafe-path', `${path}/path`, assetPath)
      if (assetKinds.has(assetPath)) check.add('duplicate-path', `${path}/path`, assetPath)
    }
    const kind = check.string(asset, 'kind', path)
    check.oneOf(kind, expected.assetKinds, `${path}/kind`)
    if (assetPath !== undefined && kind !== undefined) assetKinds.set(assetPath, kind)
    const sha256 = check.string(asset, 'sha256', path)
    if (sha256 !== undefined && !SHA256.test(sha256))
      check.add('invalid-hash', `${path}/sha256`, sha256)
    const size = check.number(asset, 'size', path)
    if (size !== undefined && (size < 0 || !Number.isInteger(size)))
      check.add('negative-size', `${path}/size`)
  }

  const signature = check.object(value, 'signature', '', true)
  if (signature) {
    const algorithm = check.string(signature, 'algorithm', '/signature')
    check.oneOf(algorithm, ['ed25519'], '/signature/algorithm')
    const keyId = check.string(signature, 'keyId', '/signature')
    if (keyId !== undefined && !SHA256.test(keyId))
      check.add('invalid-signature', '/signature/keyId', keyId)
    const signatureValue = check.string(signature, 'value', '/signature')
    if (signatureValue !== undefined && !isSignatureValue(signatureValue))
      check.add('invalid-signature', '/signature/value')
  }

  return assetKinds
}

/**
 * Checks a parsed `pack.json`. Returns every problem found, or an empty list when the manifest is valid. The files
 * themselves are checked by `verifyPackFiles`.
 */
export function validatePackManifest(value: unknown): PackIssue[] {
  const check = new Collector()
  if (!isObject(value)) {
    check.add('not-an-object', '')
    return check.issues
  }

  const assetKinds = checkPackBase(check, value, {
    format: PACK_FORMAT,
    formatVersion: PACK_FORMAT_VERSION,
    assetKinds: PACK_ASSET_KINDS
  })

  for (const [font, path] of check.objects(value, 'fonts', '', true)) {
    check.string(font, 'family', path)
    const fontPath = check.string(font, 'path', path)
    if (fontPath !== undefined) {
      if (!assetKinds.has(fontPath)) check.add('unknown-reference', `${path}/path`, fontPath)
      else if (assetKinds.get(fontPath) !== 'font')
        check.add('font-not-a-font-asset', `${path}/path`, fontPath)
    }
    const fontLicense = check.string(font, 'license', path)
    if (fontLicense !== undefined && !SPDX.test(fontLicense))
      check.add('invalid-license', `${path}/license`, fontLicense)
    if (typeof font.embeddingAllowed !== 'boolean') {
      check.add(
        font.embeddingAllowed === undefined ? 'missing-field' : 'wrong-type',
        `${path}/embeddingAllowed`
      )
    }
    check.range(font, 'weight', path, 100, 900)
    check.boolean(font, 'italic', path)
  }

  const bindingIds = new Set<string>()
  for (const [binding, path] of check.objects(value, 'bindings', '', true)) {
    check.id(binding, path, bindingIds)
    check.oneOf(check.string(binding, 'source', path), BINDING_SOURCES, `${path}/source`)
    check.string(binding, 'fallback', path, true)
  }

  const masterIds = new Set<string>()
  for (const [master, path] of check.objects(value, 'pageMasters', '', true)) {
    check.id(master, path, masterIds)
    check.oneOf(check.string(master, 'role', path), PAGE_MASTER_ROLES, `${path}/role`)
    const size = check.object(master, 'size', path)
    const width = size ? check.number(size, 'width', `${path}/size`) : undefined
    const height = size ? check.number(size, 'height', `${path}/size`) : undefined
    if ((width !== undefined && width <= 0) || (height !== undefined && height <= 0))
      check.add('negative-size', `${path}/size`)
    const margins = check.object(master, 'margins', path)
    if (margins) {
      for (const side of ['top', 'right', 'bottom', 'left']) {
        const margin = check.number(margins, side, `${path}/margins`)
        if (margin !== undefined && margin < 0)
          check.add('negative-size', `${path}/margins/${side}`)
      }
    }

    const zoneIds = new Set<string>()
    const blockIds = new Set<string>()
    for (const [zone, zonePath] of check.objects(master, 'zones', path)) {
      check.id(zone, zonePath, zoneIds)
      check.oneOf(check.string(zone, 'layout', zonePath), ZONE_LAYOUTS, `${zonePath}/layout`)
      check.number(zone, 'zIndex', zonePath, true)
      check.range(zone, 'columns', zonePath, 1, 12)
      if (typeof zone.columns === 'number' && !Number.isInteger(zone.columns))
        check.add('wrong-type', `${zonePath}/columns`, 'integer')
      const frame = check.object(zone, 'frame', zonePath)
      if (frame) {
        const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((key) =>
          check.number(frame, key, `${zonePath}/frame`)
        )
        if ((w !== undefined && w <= 0) || (h !== undefined && h <= 0))
          check.add('negative-size', `${zonePath}/frame`)
        else if (
          x !== undefined &&
          y !== undefined &&
          w !== undefined &&
          h !== undefined &&
          width !== undefined &&
          height !== undefined &&
          (x < 0 || y < 0 || x + w > width || y + h > height)
        ) {
          check.add('out-of-page', `${zonePath}/frame`)
        }
      }
      for (const [block, blockPath] of check.objects(zone, 'blocks', zonePath)) {
        check.id(block, blockPath, blockIds)
        check.oneOf(check.string(block, 'kind', blockPath), BLOCK_KINDS, `${blockPath}/kind`)
        const binding = check.string(block, 'binding', blockPath, true)
        if (binding !== undefined && !bindingIds.has(binding))
          check.add('unknown-reference', `${blockPath}/binding`, binding)
        const assetPath = check.string(block, 'assetPath', blockPath, true)
        if (assetPath !== undefined && !assetKinds.has(assetPath)) {
          check.add('unknown-reference', `${blockPath}/assetPath`, assetPath)
        }
        check.string(block, 'text', blockPath, true)
        checkBlockLook(check, block, blockPath)
      }
    }
  }

  const ruleIds = new Set<string>()
  for (const [rule, path] of check.objects(value, 'rules', '', true)) {
    check.id(rule, path, ruleIds)
    const master = check.string(rule, 'pageMaster', path)
    if (master !== undefined && !masterIds.has(master))
      check.add('unknown-reference', `${path}/pageMaster`, master)
    for (const [condition, conditionPath] of check.objects(rule, 'when', path)) {
      const kind = check.string(condition, 'kind', conditionPath)
      check.oneOf(kind, RULE_CONDITION_KINDS, `${conditionPath}/kind`)
      const conditionValue = check.string(
        condition,
        'value',
        conditionPath,
        kind !== 'document-kind' && kind !== 'field-exists'
      )
      if (kind === 'field-exists')
        check.oneOf(conditionValue, BINDING_SOURCES, `${conditionPath}/value`)
    }
  }

  checkTextStyles(check, value)
  checkDocumentKinds(check, value)
  return check.issues
}

/** Narrows a value to a manifest when it has no issues. */
export function isValidPackManifest(value: unknown): value is TemplatePackManifest {
  return validatePackManifest(value).length === 0
}

/** Checks a parsed `pack.json` of a plugin pack, like `validatePackManifest` does for template packs. */
export function validatePluginPackManifest(value: unknown): PackIssue[] {
  const check = new Collector()
  if (!isObject(value)) {
    check.add('not-an-object', '')
    return check.issues
  }
  const assetKinds = checkPackBase(check, value, {
    format: PLUGIN_PACK_FORMAT,
    formatVersion: PLUGIN_PACK_FORMAT_VERSION,
    assetKinds: PLUGIN_ASSET_KINDS
  })
  const plugin = check.object(value, 'plugin', '')
  if (!plugin) return check.issues

  const entryPoint = check.string(plugin, 'entryPoint', '/plugin')
  if (entryPoint !== undefined && assetKinds.get(entryPoint) !== 'plugin-code')
    check.add('unknown-reference', '/plugin/entryPoint', entryPoint)
  for (const [path, kind] of assetKinds) {
    // Code that never runs would look reviewed and used while being neither.
    if (kind === 'plugin-code' && path !== entryPoint)
      check.add('unknown-reference', '/plugin/entryPoint', path)
  }
  for (const [key, allowed] of [
    ['permissions', PLUGIN_PERMISSIONS],
    ['hooks', PLUGIN_HOOKS]
  ] as const) {
    const items = check.array(plugin, key, '/plugin')
    if (key === 'hooks' && items?.length === 0) check.add('missing-field', '/plugin/hooks/0')
    items?.forEach((item, index) => {
      const path = `/plugin/${key}/${index}`
      if (typeof item !== 'string') check.add('wrong-type', path, 'string')
      else if (items.indexOf(item) !== index) check.add('duplicate-id', path, item)
      else check.oneOf(item, allowed, path)
    })
  }
  return check.issues
}

/** Narrows a value to a plugin pack manifest when it has no issues. */
export function isValidPluginPackManifest(value: unknown): value is PluginPackManifest {
  return validatePluginPackManifest(value).length === 0
}
