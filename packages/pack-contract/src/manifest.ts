/**
 * The template pack format: a manifest (`pack.json`) plus the files it lists. Pecie reads packs in this format
 * and refuses any pack the validators reject.
 */

export const PACK_FORMAT = 'pecie-template-pack'

/** Raised only for changes that older readers cannot handle. */
export const PACK_FORMAT_VERSION = 1

/** The manifest's file name inside a pack. */
export const PACK_MANIFEST_PATH = 'pack.json'

export const PACK_ASSET_KINDS = [
  'export-profile',
  'citation-profile',
  'csl-style',
  'latex-template',
  'html-template',
  'theme',
  'binder-starter',
  'brand-asset',
  'font',
  'golden-file'
] as const
export type PackAssetKind = (typeof PACK_ASSET_KINDS)[number]

export const PAGE_MASTER_ROLES = [
  'cover',
  'title-page',
  'front-matter',
  'body-odd',
  'body-even',
  'chapter-opener',
  'bibliography',
  'appendix',
  'back-matter'
] as const
export type PageMasterRole = (typeof PAGE_MASTER_ROLES)[number]

export const ZONE_LAYOUTS = ['absolute', 'stack', 'grid'] as const
export type ZoneLayout = (typeof ZONE_LAYOUTS)[number]

export const BLOCK_KINDS = [
  'text',
  'rich-text',
  'image',
  'logo',
  'line',
  'shape',
  'metadata',
  'toc',
  'bibliography',
  'signature',
  'qr',
  'page-number',
  'running-header',
  'running-footer'
] as const
export type BlockKind = (typeof BLOCK_KINDS)[number]

/** Project fields a binding can read. Packs never reach anything else. */
export const BINDING_SOURCES = [
  'project.title',
  'project.subtitle',
  'project.language',
  'project.documentKind',
  'author.name',
  'author.role',
  'author.institution',
  'author.department',
  'document.title',
  'document.date'
] as const
export type BindingSource = (typeof BINDING_SOURCES)[number]

/** The kinds of document a project can be. Projects without a kind match no `document-kind` condition. */
export const DOCUMENT_KINDS = [
  'thesis',
  'paper',
  'book',
  'manual',
  'journal',
  'article',
  'videoScript',
  'screenplay'
] as const
export type DocumentKind = (typeof DOCUMENT_KINDS)[number]

/** The formats an export profile can have. */
export const EXPORT_FORMATS = [
  'pdf',
  'docx',
  'odt',
  'rtf',
  'epub',
  'html',
  'latex',
  'jats',
  'tei',
  'md',
  'txt'
] as const
export type ExportFormatName = (typeof EXPORT_FORMATS)[number]

export const RULE_CONDITION_KINDS = [
  'first',
  'odd',
  'even',
  'document-kind',
  'field-exists'
] as const
export type RuleConditionKind = (typeof RULE_CONDITION_KINDS)[number]

export const TEXT_ALIGNMENTS = ['left', 'center', 'right', 'justify'] as const
export type TextAlignment = (typeof TEXT_ALIGNMENTS)[number]

export const IMAGE_FITS = ['contain', 'cover'] as const
export type ImageFit = (typeof IMAGE_FITS)[number]

export interface PackFileEntry {
  /** Relative path inside the pack, with forward slashes. */
  path: string
  kind: string
  /** Lowercase hexadecimal SHA-256 of the file. */
  sha256: string
  /** Size in bytes. */
  size: number
}

export interface PackAsset extends PackFileEntry {
  kind: PackAssetKind
}

export interface PackFont {
  family: string
  /** Path of an asset of kind `font`. */
  path: string
  /** SPDX identifier of the font licence, such as `OFL-1.1`. */
  license: string
  /** Whether the licence allows embedding the font in exported documents. */
  embeddingAllowed: boolean
  /** Weight of this file, from 100 to 900. 400 when missing. */
  weight?: number
  italic?: boolean
}

/** Millimetres. */
export interface Frame {
  x: number
  y: number
  width: number
  height: number
}

/** How a block looks. What is missing follows the document. */
export interface BlockStyle {
  /** A font of the pack or one that Pecie ships. */
  fontFamily?: string
  /** Points. */
  fontSize?: number
  /** From 100 to 900. */
  fontWeight?: number
  italic?: boolean
  /** Multiple of the font size. */
  lineHeight?: number
  align?: TextAlignment
  /** Colour of text, lines and QR codes, as `#rgb` or `#rrggbb`, like the other colours. */
  color?: string
  background?: string
  borderColor?: string
  /** Millimetres. For lines and signatures, the thickness of the line. */
  borderWidth?: number
  /** Millimetres left empty above the block, in `stack` and `grid` zones. */
  spaceBefore?: number
  /** How an image fills its frame. */
  fit?: ImageFit
}

/**
 * - `text`, `metadata`: the bound field, or `text`.
 * - `rich-text`: the same, with `**bold**` and `*italic*`.
 * - `page-number`: `text` with `{page}` and `{pages}`; just the page number without a text.
 * - `running-header`, `running-footer`: the bound field or `text`; without either, the title of the current chapter.
 * - `signature`: a line to sign on, with the bound field or `text` under it.
 * - `qr`: a QR code of the bound field or `text`.
 * - `toc`, `bibliography`: the frame of the zone becomes the area where the table of contents or the bibliography
 *   runs, over as many pages as it needs. `text` is its heading.
 */
export interface BlockDefinition {
  id: string
  kind: BlockKind
  /** Id of a binding that supplies the block's text. */
  binding?: string
  /** Path of an asset the block shows, for images and logos. */
  assetPath?: string
  /** Fixed text, for text blocks without a binding. */
  text?: string
  /** Place inside the zone. Zones that are not `absolute` use only its width and height. */
  frame?: Frame
  style?: BlockStyle
}

export interface ZoneDefinition {
  id: string
  layout: ZoneLayout
  frame: Frame
  /** Below zero the zone is printed under the document text, otherwise over it. */
  zIndex?: number
  /** Number of columns of a `grid` zone. 2 when missing. */
  columns?: number
  blocks: BlockDefinition[]
}

export interface PageMasterDefinition {
  id: string
  role: PageMasterRole
  /** Millimetres. */
  size: { width: number; height: number }
  /** Millimetres. */
  margins: { top: number; right: number; bottom: number; left: number }
  zones: ZoneDefinition[]
}

export interface BindingDefinition {
  id: string
  source: BindingSource
  /** Text used when the project field is empty. */
  fallback?: string
}

export interface RuleCondition {
  kind: RuleConditionKind
  /** The document kind for `document-kind`, the binding source for `field-exists`. */
  value?: string
}

/**
 * Chooses among the page masters of one role. The first rule whose conditions all hold wins; when none does, the
 * first page master of that role without rules is used.
 */
export interface RuleSetDefinition {
  id: string
  /** Id of the page master used when every condition holds. */
  pageMaster: string
  when: RuleCondition[]
}

/** Whole paragraphs, or words inside a paragraph. */
export const TEXT_STYLE_KINDS = ['paragraph', 'text'] as const
export type TextStyleKind = (typeof TEXT_STYLE_KINDS)[number]

/** Classes that already mean something in a document, so no text style can take them. */
export const RESERVED_TEXT_STYLE_IDS = [
  'appendix',
  'column',
  'columns',
  'mark',
  'references',
  'smallcaps',
  'ul',
  'underline',
  'unlisted',
  'unnumbered'
] as const
export const RESERVED_TEXT_STYLE_PREFIXES = ['font-', 'pecie-', 'csl-'] as const

export interface TextStyleBorder {
  width: number
  /** The colour of the text when missing. */
  color?: string
}

/** How text of a style looks. What is missing follows the document. Lengths are millimetres. */
export interface TextStyleLook {
  /** A font of the pack or one that Pecie ships. */
  fontFamily?: string
  /** Points. */
  fontSize?: number
  /** From 100 to 900. */
  fontWeight?: number
  italic?: boolean
  uppercase?: boolean
  /** `#rgb` or `#rrggbb`. */
  color?: string
  background?: string
  /** Points added between letters. */
  letterSpacing?: number
  /** This and what follows only for paragraphs. Multiple of the font size. */
  lineHeight?: number
  align?: TextAlignment
  spaceBefore?: number
  spaceAfter?: number
  indentLeft?: number
  indentRight?: number
  /** Below zero, the first line starts further left than the others. */
  indentFirstLine?: number
  /** Never leaves the paragraph alone at the bottom of a page. */
  keepWithNext?: boolean
  /** Never splits the paragraph between two pages. */
  keepTogether?: boolean
  borderTop?: TextStyleBorder
  borderBottom?: TextStyleBorder
}

/**
 * A named style that people choose while writing. The text carries its id as a class, `::: {.id}` around whole
 * paragraphs and `[words]{.id}` inside one. Word and LibreOffice documents carry its name. The look applies to each
 * paragraph of a block; lists and quotations inside it keep their own.
 */
export interface TextStyleDefinition {
  id: string
  name: string
  kind: TextStyleKind
  look?: TextStyleLook
  /** Only for paragraphs: the id of the paragraph style that usually follows, which can be this one. */
  next?: string
}

export interface PackSignature {
  algorithm: 'ed25519'
  /** SHA-256 of the raw public key, in lowercase hexadecimal. */
  keyId: string
  /** Base64 signature of the canonical manifest bytes. */
  value: string
}

/** What every pack says about itself, whatever it carries. */
export interface PackManifestBase {
  format: string
  formatVersion: number
  /** Reverse-domain id, such as `org.example.thesis`. */
  id: string
  /** Semantic version of the pack. */
  version: string
  title: string
  description?: string
  publisher: { name: string; url?: string }
  /** SPDX identifier, or `LicenseRef-` followed by a name for other licences. */
  license: string
  /** Pecie versions the pack works with, such as `>=0.2.15 <0.4.0`. */
  compatibility: { pecie: string }
  /** Every file of the pack except the manifest. */
  assets: PackFileEntry[]
  signature?: PackSignature
}

export interface TemplatePackManifest extends PackManifestBase {
  format: typeof PACK_FORMAT
  formatVersion: typeof PACK_FORMAT_VERSION
  assets: PackAsset[]
  fonts?: PackFont[]
  pageMasters?: PageMasterDefinition[]
  bindings?: BindingDefinition[]
  rules?: RuleSetDefinition[]
  textStyles?: TextStyleDefinition[]
  /** The kinds of document the pack is made for. Readers suggest it there, and allow it everywhere. */
  documentKinds?: DocumentKind[]
}
