import { EventEmitter } from 'node:events'

import type { BrowserWindow } from 'electron'
import { beforeEach, expect, it, vi } from 'vitest'

vi.mock('electron', async () => {
  const { EventEmitter: Emitter } = await import('node:events')
  return { app: new Emitter(), ipcMain: new Emitter() }
})
const { ipcMain } = await import('electron')
const { saveTextBeforeClose } = await import('./close-guard')

/** A window that closes unless somebody stops it. */
function guardedWindow() {
  const contents = Object.assign(new EventEmitter(), {
    isDestroyed: () => false,
    isCrashed: () => false,
    // Electron says so until the last picture of the page has arrived.
    isLoadingMainFrame: () => true,
    send: vi.fn(),
  })
  const window = Object.assign(new EventEmitter(), {
    webContents: contents,
    closed: false,
    close() {
      const event = { stopped: false, preventDefault: () => (event.stopped = true) }
      window.emit('close', event)
      window.closed = !event.stopped
    },
  })
  saveTextBeforeClose(window as unknown as BrowserWindow)
  return { window, contents }
}

beforeEach(() => {
  ipcMain.removeAllListeners()
})

it('asks the page as soon as its document is there, also while its pictures are still loading', () => {
  const { window, contents } = guardedWindow()
  contents.emit('did-navigate')
  contents.emit('dom-ready')
  window.close()
  expect(window.closed).toBe(false)
  expect(contents.send).toHaveBeenCalledWith('window:closing')
  ipcMain.emit('window:closing-answer', { sender: contents }, true)
  expect(window.closed).toBe(true)
})

it('closes at once when the page is not there yet, the first time and after a reload', () => {
  const first = guardedWindow()
  first.window.close()
  expect(first.window.closed).toBe(true)

  const again = guardedWindow()
  again.contents.emit('dom-ready')
  again.contents.emit('did-navigate')
  again.window.close()
  expect(again.window.closed).toBe(true)
  expect(again.contents.send).not.toHaveBeenCalled()
})
