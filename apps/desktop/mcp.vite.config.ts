import { builtinModules } from 'node:module'
import { resolve } from 'node:path'

import { defineConfig } from 'vite'

import { workspaceAliases } from '../../workspace-aliases'

const builtins = new Set(builtinModules.flatMap((name) => [name, `node:${name}`]))

/**
 * The server for AI assistants as one self-contained file: the app copies it out of its package, and
 * assistants start it in Node mode, where Electron's own modules do not exist. An import of anything
 * but Node stops the build.
 */
export default defineConfig({
  root: __dirname,
  publicDir: false,
  resolve: { alias: workspaceAliases },
  ssr: { noExternal: true },
  build: {
    ssr: resolve(__dirname, 'src/main/assistant-server.ts'),
    outDir: resolve(__dirname, 'out/main/mcp'),
    emptyOutDir: true,
    target: 'node20',
    minify: false,
    rollupOptions: {
      external: (id) => {
        if (builtins.has(id)) return true
        // Only the app reads the text of attached PDFs, to search it.
        if (id.startsWith('pdfjs-dist/')) return true
        if (id === 'electron') throw new Error('The server for assistants must not import Electron')
        return false
      },
      output: { format: 'cjs', entryFileNames: 'pecie-mcp.cjs', inlineDynamicImports: true }
    }
  }
})
