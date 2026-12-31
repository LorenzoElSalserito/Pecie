import desktopPackage from '../../package.json'
import { runAssistantServer } from '../../../../packages/infrastructure/src/mcp/main'

/** Entry of `out/main/mcp/pecie-mcp.cjs`: one file built on its own, without Electron (mcp.vite.config.ts). */
runAssistantServer(desktopPackage.version).then(
  (code) => process.exit(code),
  (error: unknown) => {
    process.stderr.write(`[Pecie MCP] ${error instanceof Error ? error.message : String(error)}\n`)
    process.exit(1)
  }
)
