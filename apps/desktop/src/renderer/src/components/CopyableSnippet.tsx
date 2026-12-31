import { useEffect, useState } from 'react'

import type { SupportedLocale } from '@pecie/schemas'
import { Icon } from '@pecie/ui'

import { t } from '../i18n'

export function CopyableSnippet({ code, locale }: { code: string; locale: SupportedLocale }): React.JSX.Element {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  // Another text took its place: that one was not copied.
  useEffect(() => setCopied(false), [code])

  const label = t(locale, copied ? 'snippetCopied' : 'copySnippet')
  return (
    <div className="copyable-snippet">
      {/* Reachable with the keyboard: a long line scrolls. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <pre tabIndex={0}>{code}</pre>
      <button
        aria-label={label}
        className="copyable-snippet__btn"
        onClick={() => {
          navigator.clipboard.writeText(code).then(
            () => setCopied(true),
            () => setCopied(false)
          )
        }}
        title={label}
        type="button"
      >
        <Icon name={copied ? 'check-lg' : 'clipboard'} />
      </button>
      <span className="sr-only" role="status">
        {copied ? t(locale, 'snippetCopied') : ''}
      </span>
    </div>
  )
}
