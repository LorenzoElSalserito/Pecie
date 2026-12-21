import { defineConfig } from 'vitest/config'
import { workspaceAliases } from '../../workspace-aliases'

export default defineConfig({
  resolve: { alias: workspaceAliases },
  test: {
    // better-sqlite3 is a native module: loaded in several worker threads of one process, it can crash the whole
    // run when a thread is torn down. Separate processes keep each test file's native state apart.
    pool: 'forks'
  }
})
