import { fileURLToPath } from 'node:url'

/**
 * Where the internal packages live. npm normally exposes them through links in node_modules;
 * naming the folders here lets Vite and Vitest work on disks that do not support links, too.
 */
export const workspaceAliases = Object.fromEntries(
  ['domain', 'infrastructure', 'pack-contract', 'schemas', 'ui'].map((name) => [
    `@pecie/${name}`,
    fileURLToPath(new URL(`./packages/${name}`, import.meta.url))
  ])
)
