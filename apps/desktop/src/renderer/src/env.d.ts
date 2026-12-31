/// <reference types="vite/client" />

import type { DocumentChangedEvent, IpcContractMap, ProjectChangedEvent } from '@pecie/schemas'

type PecieApi = {
  invokeSafe: <TChannel extends keyof IpcContractMap>(
    channel: TChannel,
    payload: IpcContractMap[TChannel]['request']
  ) => Promise<IpcContractMap[TChannel]['response']>
  /** Calls `listener` when something other than the editor saved a document. Returns the unsubscribe function. */
  onDocumentChanged: (listener: (change: DocumentChangedEvent) => void) => () => void
  onProjectChanged: (listener: (change: ProjectChangedEvent) => void) => () => void
  /**
   * Calls `listener` when the window is about to close, which waits for the answer: false keeps the window open.
   * Returns the unsubscribe function.
   */
  onWindowClosing: (listener: () => Promise<boolean>) => () => void
}

declare global {
  interface Window {
    pecie: PecieApi
  }
}

export {}
