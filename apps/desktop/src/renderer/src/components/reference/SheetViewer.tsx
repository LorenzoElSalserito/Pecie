import { useId, useRef, useState } from 'react'

import { ATTACHMENT_SHEET_LIMITS, type AttachmentSheet, type SupportedLocale } from '@pecie/schemas'

import { t } from '../../i18n'

function columnLabel(index: number): string {
  let label = ''
  for (let value = index + 1; value > 0; value = Math.floor((value - 1) / 26)) {
    label = String.fromCharCode(65 + ((value - 1) % 26)) + label
  }
  return label
}

export function SheetViewer({ locale, sheets }: { locale: SupportedLocale; sheets: AttachmentSheet[] }): React.JSX.Element {
  const [active, setActive] = useState(0)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const baseId = useId()
  const sheet = sheets[Math.min(active, sheets.length - 1)]
  const sheetName = (entry: AttachmentSheet, index: number): string =>
    entry.name || t(locale, 'sheetUntitled', { number: String(index + 1) })

  const focusTab = (index: number): void => {
    const next = (index + sheets.length) % sheets.length
    setActive(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <div className="sheet-view">
      {sheets.length > 1 ? (
        <div aria-label={t(locale, 'sheetTabsLabel')} className="sheet-view__tabs" role="tablist">
          {sheets.map((entry, index) => (
            <button
              aria-controls={`${baseId}-panel`}
              aria-selected={index === active}
              className="sheet-view__tab"
              id={`${baseId}-tab-${index}`}
              key={`${entry.name}-${index}`}
              onClick={() => setActive(index)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight') focusTab(index + 1)
                else if (event.key === 'ArrowLeft') focusTab(index - 1)
                else if (event.key === 'Home') focusTab(0)
                else if (event.key === 'End') focusTab(sheets.length - 1)
                else return
                event.preventDefault()
              }}
              ref={(element) => {
                tabRefs.current[index] = element
              }}
              role="tab"
              tabIndex={index === active ? 0 : -1}
              type="button"
            >
              {sheetName(entry, index)}
            </button>
          ))}
        </div>
      ) : null}
      <div
        aria-labelledby={sheets.length > 1 ? `${baseId}-tab-${active}` : undefined}
        className="sheet-view__panel"
        id={`${baseId}-panel`}
        role={sheets.length > 1 ? 'tabpanel' : undefined}
        tabIndex={0}
      >
        {!sheet || sheet.rows.length === 0 ? (
          <p className="reference-pane__notice">{t(locale, 'sheetEmpty')}</p>
        ) : (
          <table className="sheet-view__table">
            <caption className="sr-only">{sheetName(sheet, active)}</caption>
            <thead>
              <tr>
                <td className="sheet-view__corner" />
                {sheet.rows[0]!.map((_, index) => (
                  <th key={index} scope="col">
                    {columnLabel(index)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sheet.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  <th scope="row">{rowIndex + 1}</th>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {sheet?.truncated ? (
        <p className="reference-pane__notice reference-pane__notice--footer">
          {t(locale, 'sheetTruncated', { rows: String(ATTACHMENT_SHEET_LIMITS.rows), columns: String(ATTACHMENT_SHEET_LIMITS.columns) })}
        </p>
      ) : null}
    </div>
  )
}
