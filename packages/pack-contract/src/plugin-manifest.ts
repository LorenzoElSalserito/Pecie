import type { PackFileEntry, PackManifestBase } from './manifest'

/**
 * The plugin pack format: one plugin in an archive like that of a template pack, with the same `pack.json`, file
 * list and signature. Only `format`, the kinds of files and the `plugin` field differ.
 */
export const PLUGIN_PACK_FORMAT = 'pecie-plugin-pack'

/** Raised only for changes that older readers cannot handle. */
export const PLUGIN_PACK_FORMAT_VERSION = 1

export const PLUGIN_PACK_FILE_EXTENSION = '.pe-plugin'

/** `plugin-code` is the script Pecie runs; `documentation` is for people, such as a licence or a readme. */
export const PLUGIN_ASSET_KINDS = ['plugin-code', 'documentation'] as const
export type PluginAssetKind = (typeof PLUGIN_ASSET_KINDS)[number]

export const PLUGIN_PERMISSIONS = [
  'project.read',
  'project.write',
  'export.read',
  'export.write',
  'citations.write',
  'logs.read'
] as const
export type PluginPackPermission = (typeof PLUGIN_PERMISSIONS)[number]

export const PLUGIN_HOOKS = [
  'onProjectOpen',
  'onDocumentSave',
  'onExportProfileLoaded',
  'onExportBeforeWrite'
] as const
export type PluginPackHook = (typeof PLUGIN_HOOKS)[number]

export interface PluginPackManifest extends PackManifestBase {
  format: typeof PLUGIN_PACK_FORMAT
  formatVersion: typeof PLUGIN_PACK_FORMAT_VERSION
  assets: (PackFileEntry & { kind: PluginAssetKind })[]
  plugin: {
    /**
     * Path of the only `plugin-code` file: a CommonJS script that sets `module.exports.hooks`. It runs isolated and
     * cannot load other files or modules, so a plugin made of several files must be joined into one first.
     */
    entryPoint: string
    /** What the plugin may do. Pecie shows the list before installing. */
    permissions: PluginPackPermission[]
    /** When it runs. At least one. */
    hooks: PluginPackHook[]
  }
}
