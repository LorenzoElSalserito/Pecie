import { useCallback, useEffect, useRef, useState } from 'react'

import type { SupportedLocale } from '@pecie/schemas'
import { Icon } from '@pecie/ui'

import { t } from '../../i18n'
import { loadPdfJs, openPdfDocument, PdfPageView, type PdfZoom } from './pdf-view'

type PdfViewerProps = {
  locale: SupportedLocale
  projectPath: string
  /** Project-relative path under `assets/`. */
  relativePath: string
  onError: () => void
}

const ZOOM_STEPS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3]

export function PdfViewer({ locale, projectPath, relativePath, onError }: PdfViewerProps): React.JSX.Element {
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const viewRef = useRef<PdfPageView | null>(null)
  const zoomRef = useRef<PdfZoom>({ mode: 'fit' })
  const [pageCount, setPageCount] = useState(0)
  const [page, setPage] = useState(1)
  const [pageInput, setPageInput] = useState('1')
  const [scale, setScale] = useState(1)
  const [zoomMode, setZoomMode] = useState<PdfZoom['mode']>('fit')

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    let cancelled = false
    let view: PdfPageView | null = null
    let destroyDocument: (() => void) | null = null
    zoomRef.current = { mode: 'fit' }
    setZoomMode('fit')
    setPageCount(0)
    setPage(1)
    setPageInput('1')

    void (async () => {
      try {
        const [{ data }, pdfjs] = await Promise.all([
          window.pecie.invokeSafe('attachment:read-bytes', { projectPath, relativePath }),
          loadPdfJs()
        ])
        if (cancelled) return
        const pdf = await openPdfDocument(data)
        destroyDocument = () => void pdf.destroy()
        if (cancelled) {
          destroyDocument()
          return
        }
        view = new PdfPageView(pdfjs, pdf, scroller, (number) =>
          t(locale, 'pdfPageStatus', { page: String(number), total: String(pdf.numPages) })
        )
        await view.mount(zoomRef.current)
        if (cancelled) return
        viewRef.current = view
        setPageCount(view.pageCount)
        setScale(view.currentScale)
      } catch {
        if (!cancelled) onError()
      }
    })()

    return () => {
      cancelled = true
      viewRef.current = null
      view?.destroy()
      destroyDocument?.()
    }
  }, [locale, onError, projectPath, relativePath])

  // Fit-to-width follows the panel's width as it is resized.
  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const observer = new ResizeObserver(() => {
      if (zoomRef.current.mode === 'fit' && viewRef.current) {
        viewRef.current.setZoom(zoomRef.current)
        setScale(viewRef.current.currentScale)
      }
    })
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [])

  const applyZoom = useCallback((zoom: PdfZoom) => {
    zoomRef.current = zoom
    setZoomMode(zoom.mode)
    if (viewRef.current) {
      viewRef.current.setZoom(zoom)
      setScale(viewRef.current.currentScale)
    }
  }, [])

  const stepZoom = (direction: 1 | -1): void => {
    const next =
      direction > 0
        ? ZOOM_STEPS.find((step) => step > scale + 0.001) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1]!
        : [...ZOOM_STEPS].reverse().find((step) => step < scale - 0.001) ?? ZOOM_STEPS[0]!
    applyZoom({ mode: 'scale', scale: next })
  }

  const goTo = (target: number): void => {
    const clamped = Math.min(Math.max(target, 1), pageCount || 1)
    viewRef.current?.goToPage(clamped)
    setPage(clamped)
    setPageInput(String(clamped))
  }

  const zoomPercent = String(Math.round(scale * 100))

  return (
    <div className="pdf-view">
      <div className="reference-toolbar" role="toolbar" aria-label={t(locale, 'referencePaneLabel')}>
        <button
          aria-label={t(locale, 'pdfPreviousPage')}
          className="reference-toolbar__button"
          disabled={page <= 1}
          onClick={() => goTo(page - 1)}
          title={t(locale, 'pdfPreviousPage')}
          type="button"
        >
          <Icon name="chevron-up" />
        </button>
        <button
          aria-label={t(locale, 'pdfNextPage')}
          className="reference-toolbar__button"
          disabled={pageCount === 0 || page >= pageCount}
          onClick={() => goTo(page + 1)}
          title={t(locale, 'pdfNextPage')}
          type="button"
        >
          <Icon name="chevron-down" />
        </button>
        <form
          className="reference-toolbar__page"
          onSubmit={(event) => {
            event.preventDefault()
            const value = Number.parseInt(pageInput, 10)
            if (Number.isFinite(value)) goTo(value)
            else setPageInput(String(page))
          }}
        >
          <input
            aria-label={t(locale, 'pdfPageInput')}
            className="reference-toolbar__page-input"
            inputMode="numeric"
            onBlur={() => setPageInput(String(page))}
            onChange={(event) => setPageInput(event.target.value.replace(/\D/g, ''))}
            value={pageInput}
          />
          <span aria-live="polite" className="reference-toolbar__page-total">
            {pageCount > 0 ? `/ ${pageCount}` : ''}
          </span>
        </form>
        <span className="reference-toolbar__spacer" />
        <button
          aria-label={t(locale, 'pdfZoomOut')}
          className="reference-toolbar__button"
          disabled={scale <= ZOOM_STEPS[0]! + 0.001}
          onClick={() => stepZoom(-1)}
          title={t(locale, 'pdfZoomOut')}
          type="button"
        >
          <Icon name="dash-lg" />
        </button>
        <span className="reference-toolbar__zoom" aria-label={t(locale, 'pdfZoomLevel', { value: zoomPercent })}>
          {zoomPercent}%
        </span>
        <button
          aria-label={t(locale, 'pdfZoomIn')}
          className="reference-toolbar__button"
          disabled={scale >= ZOOM_STEPS[ZOOM_STEPS.length - 1]! - 0.001}
          onClick={() => stepZoom(1)}
          title={t(locale, 'pdfZoomIn')}
          type="button"
        >
          <Icon name="plus-lg" />
        </button>
        <button
          aria-label={t(locale, 'pdfFitWidth')}
          aria-pressed={zoomMode === 'fit'}
          className="reference-toolbar__button"
          onClick={() => applyZoom({ mode: 'fit' })}
          title={t(locale, 'pdfFitWidth')}
          type="button"
        >
          <Icon name="arrows-expand-vertical" />
        </button>
      </div>
      <div
        className="pdf-view__scroller"
        data-testid="pdf-viewer-pages"
        onScroll={() => {
          const current = viewRef.current?.currentPage()
          if (current && current !== page) {
            setPage(current)
            setPageInput(String(current))
          }
        }}
        ref={scrollerRef}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard (WCAG 2.1.1)
        tabIndex={0}
      />
    </div>
  )
}
