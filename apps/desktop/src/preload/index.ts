import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'

import type { DocumentChangedEvent, IpcContractMap } from '@pecie/schemas'

type PecieApi = {
  invokeSafe: <TChannel extends keyof IpcContractMap>(
    channel: TChannel,
    payload: IpcContractMap[TChannel]['request']
  ) => Promise<IpcContractMap[TChannel]['response']>
  /** Calls `listener` when something other than the editor saved a document. Returns the unsubscribe function. */
  onDocumentChanged: (listener: (change: DocumentChangedEvent) => void) => () => void
  /**
   * Calls `listener` when the window is about to close, which waits for the answer: false keeps the window open.
   * Returns the unsubscribe function.
   */
  onWindowClosing: (listener: () => Promise<boolean>) => () => void
}

let beforeClosing: (() => Promise<boolean>) | undefined
ipcRenderer.on('window:closing', () => {
  // Without anyone to ask there is nothing to save; an error must not close the window on unsaved text.
  void (beforeClosing?.() ?? Promise.resolve(true))
    .catch(() => false)
    .then((mayClose) => ipcRenderer.send('window:closing-answer', mayClose))
})

const api: PecieApi = {
  invokeSafe: (channel, payload) => ipcRenderer.invoke(channel as string, payload),
  onDocumentChanged: (listener) => {
    const handler = (_event: IpcRendererEvent, change: unknown): void => {
      if (!change || typeof change !== 'object') {
        return
      }
      const { projectPath, documentId } = change as Record<string, unknown>
      if (typeof projectPath === 'string' && typeof documentId === 'string') {
        listener({ projectPath, documentId })
      }
    }
    ipcRenderer.on('document:changed', handler)
    return () => {
      ipcRenderer.removeListener('document:changed', handler)
    }
  },
  onWindowClosing: (listener) => {
    beforeClosing = listener
    return () => {
      if (beforeClosing === listener) beforeClosing = undefined
    }
  }
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('pecie', api)
}
