import { describe, expect, it, vi } from 'vitest'

import { registerPendingText, savePendingText } from './pending-saves'

describe('pending text', () => {
  it('saves every open place, and says when one could not be saved', async () => {
    expect(await savePendingText()).toBe(true)

    const savePage = vi.fn(async () => true)
    const closePage = registerPendingText(savePage)
    const closeOther = registerPendingText(async () => false)
    expect(await savePendingText()).toBe(false)
    expect(savePage).toHaveBeenCalledOnce()

    closeOther()
    expect(await savePendingText()).toBe(true)
    closePage()
    await savePendingText()
    expect(savePage).toHaveBeenCalledTimes(2)
  })
})
