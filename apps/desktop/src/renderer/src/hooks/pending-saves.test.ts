import { describe, expect, it, vi } from 'vitest'

import type { DocumentRecord } from '@pecie/schemas'

import { pageBeingWritten, registerPendingText, savePendingText, withAddedText, writePage } from './pending-saves'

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

  it('leaves out the place that asks', async () => {
    const saveOwn = vi.fn(async () => false)
    const close = registerPendingText(saveOwn)
    expect(await savePendingText(saveOwn)).toBe(true)
    expect(saveOwn).not.toHaveBeenCalled()
    close()
  })

  it('hands a page written by a command to the places still open, before the saves that wait for it', async () => {
    const order: string[] = []
    const closePage = registerPendingText(async () => true, ({ body }, projectPath) => order.push(`taken ${body} of ${projectPath}`))
    registerPendingText(async () => true, () => order.push('closed'))()
    const page = (body: string): { targetDocument: DocumentRecord } => ({
      targetDocument: { documentId: 'one', path: 'docs/one.md', title: 'One', body, frontmatter: {} } as DocumentRecord
    })
    expect(pageBeingWritten()).toBeNull()
    let endFirst = (): void => undefined
    const first = writePage('/project', () => new Promise<{ targetDocument: DocumentRecord }>((resolve) => (endFirst = () => resolve(page('first')))))
    const second = writePage('/project', async () => page('second'))
    const save = pageBeingWritten()?.then(() => order.push('saved'))
    await second
    expect(order).toEqual(['taken second of /project'])
    endFirst()
    expect(await first).toEqual(page('first'))
    await save
    expect(order).toEqual(['taken second of /project', 'taken first of /project', 'saved'])
    expect(pageBeingWritten()).toBeNull()

    await expect(writePage('/project', async () => Promise.reject(new Error('refused')))).rejects.toThrow('refused')
    await pageBeingWritten()
    expect(pageBeingWritten()).toBeNull()
    closePage()
  })
})

describe('withAddedText', () => {
  const saved = 'First.\n\nLast.\n'
  const inTheMiddle = 'First.\n\nNote.\n\nLast.'

  it('shows the page as it was written when nothing was typed', () => {
    expect(withAddedText(saved, saved, inTheMiddle)).toBe(inTheMiddle)
  })

  it('keeps the words typed in the meantime and the note', () => {
    expect(withAddedText('First.\n\nLast. Typed\n', saved, inTheMiddle)).toBe('First.\n\nNote.\n\nLast. Typed\n')
    expect(withAddedText('Typed First.\n\nLast.\n', saved, inTheMiddle)).toBe('Typed First.\n\nLast.\n\nNote.\n')
    expect(withAddedText('First.\n\nLast. Typed\n', saved, 'First.\n\nLast.\n\nNote.')).toBe('First.\n\nLast. Typed\n\nNote.\n')
  })

  it('never joins the words typed to the note', () => {
    expect(withAddedText('Typed', '', 'Note.')).toBe('Typed\n\nNote.\n')
    expect(withAddedText('First. Typed', 'First.', 'First.\n\nNote.')).toBe('First. Typed\n\nNote.\n')
  })

  it('compares from the first word, because the command trims the page', () => {
    expect(withAddedText('\nFirst.\n\nLast. Typed\n', '\nFirst.\n\nLast.\n', inTheMiddle)).toBe('\nFirst.\n\nNote.\n\nLast. Typed\n')
    expect(withAddedText('\nFirst. Typed\n', '\nFirst.\n', 'First.\n\nNote.')).toBe('\nFirst. Typed\n\nNote.\n')
  })
})
