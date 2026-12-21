import { readdirSync, readFileSync } from 'fs'
import { join, resolve } from 'path'
import { defineConfig } from 'electron-vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { workspaceAliases } from '../../workspace-aliases'

/**
 * Copies pdf.js character maps and standard fonts next to the renderer build (`pdfjs/cmaps`,
 * `pdfjs/standard_fonts`). The PDF viewer loads them from there when a document uses CJK encodings
 * or non-embedded base fonts: local files, no network.
 */
function pdfjsAssets(): Plugin {
  const pdfjsRoot = resolve(__dirname, '../../node_modules/pdfjs-dist')
  return {
    name: 'pecie-pdfjs-assets',
    apply: 'build',
    generateBundle() {
      for (const folder of ['cmaps', 'standard_fonts']) {
        for (const file of readdirSync(join(pdfjsRoot, folder))) {
          this.emitFile({ type: 'asset', fileName: `pdfjs/${folder}/${file}`, source: readFileSync(join(pdfjsRoot, folder, file)) })
        }
      }
    }
  }
}

export default defineConfig({
  main: {
    resolve: {
      alias: {
        ...workspaceAliases,
        '@renderer': resolve(__dirname, 'src/renderer/src')
      }
    },
    build: {
      rollupOptions: {
        external: ['better-sqlite3'],
        input: {
          index: resolve(__dirname, 'src/main/index.ts')
        }
      }
    }
  },
  preload: {
    resolve: { alias: workspaceAliases },
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'src/preload/index.ts')
        }
      }
    }
  },
  renderer: {
    root: resolve(__dirname, 'src/renderer'),
    resolve: {
      alias: {
        ...workspaceAliases,
        '@renderer': resolve(__dirname, 'src/renderer/src')
      }
    },
    plugins: [react(), pdfjsAssets()]
  }
})
