import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import type { AttachmentChapter, AttachmentPreviewResponse, AttachmentRecord, AttachmentSlide, SupportedLocale } from '@pecie/schemas'
import { Button, Icon, IconButton, type IconName } from '@pecie/ui'

import { t } from '../../i18n'
import { PdfViewer } from './PdfViewer'
import { sanitizeHtml } from './sanitize-html'
import { SheetViewer } from './SheetViewer'

type Preview = AttachmentPreviewResponse['preview']

type ReferencePaneProps = {
  locale: SupportedLocale
  projectPath: string
  attachment: AttachmentRecord
  onClose: () => void
}

type LoadState = { status: 'loading' } | { status: 'ready'; preview: Preview } | { status: 'failed' }

const ICON_BY_KIND: Record<Preview['kind'], IconName> = {
  pdf: 'file-earmark-pdf',
  epub: 'book',
  html: 'file-earmark-richtext',
  text: 'file-earmark-text',
  sheet: 'file-earmark-spreadsheet',
  slides: 'file-earmark-slides',
  image: 'file-earmark-image',
  unsupported: 'paperclip'
}

/**
 * Read-only viewer for a project attachment, shown beside the editor so a source can be read while
 * writing. PDFs are drawn in the renderer from the file's bytes; every other format arrives already
 * converted by the main process.
 */
export function ReferencePane({ locale, projectPath, attachment, onClose }: ReferencePaneProps): React.JSX.Element {
  const isPdf = attachment.extension.toLowerCase() === 'pdf'
  const [state, setState] = useState<LoadState>(isPdf ? { status: 'ready', preview: { kind: 'pdf' } } : { status: 'loading' })

  useEffect(() => {
    if (isPdf) {
      setState({ status: 'ready', preview: { kind: 'pdf' } })
      return
    }
    let cancelled = false
    setState({ status: 'loading' })
    window.pecie
      .invokeSafe('attachment:preview', { projectPath, relativePath: attachment.relativePath })
      .then((response) => {
        if (!cancelled) setState({ status: 'ready', preview: response.preview })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'failed' })
      })
    return () => {
      cancelled = true
    }
  }, [attachment.relativePath, isPdf, projectPath])

  // Opened from a drawer that closes at once: the keyboard comes here instead of being lost with it.
  const paneRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (document.activeElement === document.body) paneRef.current?.focus()
  }, [])

  const markFailed = useCallback(() => setState({ status: 'failed' }), [])
  const openExternally = (): void => {
    void window.pecie.invokeSafe('path:openInFileManager', { path: attachment.absolutePath })
  }

  const kind = state.status === 'ready' ? state.preview.kind : isPdf ? 'pdf' : 'unsupported'

  return (
    <section aria-label={t(locale, 'referencePaneLabel')} className="reference-pane" data-testid="reference-pane" ref={paneRef} tabIndex={-1}>
      <header className="reference-pane__header">
        <Icon className="reference-pane__icon" name={ICON_BY_KIND[kind]} />
        <h2 className="reference-pane__title" title={attachment.name}>
          {attachment.name}
        </h2>
        <IconButton aria-label={t(locale, 'referenceOpenExternal')} onClick={openExternally} size="sm" type="button">
          <Icon name="box-arrow-up-right" />
        </IconButton>
        <IconButton aria-label={t(locale, 'referenceClose')} onClick={onClose} size="sm" type="button">
          <Icon name="x-lg" />
        </IconButton>
      </header>
      <div className={`reference-pane__body reference-pane__body--${kind}`}>
        {state.status === 'loading' ? (
          <p className="reference-pane__notice" role="status">
            {t(locale, 'loadingDocument')}
          </p>
        ) : state.status === 'failed' || state.preview.error || state.preview.kind === 'unsupported' ? (
          <div className="reference-pane__problem" role="status">
            <p>
              {t(
                locale,
                state.status === 'ready' && state.preview.error === 'too-large'
                  ? 'referenceTooLarge'
                  : state.status === 'ready' && state.preview.kind === 'unsupported'
                    ? 'referenceUnsupported'
                    : 'referenceUnreadable'
              )}
            </p>
            <Button onClick={openExternally} size="sm" type="button" variant="secondary">
              {t(locale, 'referenceOpenExternal')}
            </Button>
          </div>
        ) : (
          <PreviewBody
            attachment={attachment}
            locale={locale}
            onError={markFailed}
            preview={state.preview}
            projectPath={projectPath}
          />
        )}
      </div>
    </section>
  )
}

function PreviewBody({
  locale,
  projectPath,
  attachment,
  preview,
  onError
}: {
  locale: SupportedLocale
  projectPath: string
  attachment: AttachmentRecord
  preview: Preview
  onError: () => void
}): React.JSX.Element {
  switch (preview.kind) {
    case 'pdf':
      return <PdfViewer locale={locale} onError={onError} projectPath={projectPath} relativePath={attachment.relativePath} />
    case 'sheet':
      return <SheetViewer locale={locale} sheets={preview.sheets ?? []} />
    case 'epub':
      return <BookViewer chapters={preview.chapters ?? []} locale={locale} />
    case 'slides':
      return <SlidesViewer locale={locale} slides={preview.slides ?? []} />
    case 'image':
      return (
        <div className="reference-image">
          <img alt={attachment.name} src={preview.imageDataUrl} />
        </div>
      )
    case 'html':
      return <RichDocument html={preview.htmlContent ?? ''} locale={locale} />
    default:
      return preview.textContent?.trim() ? (
        <pre
          className="reference-text"
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard (WCAG 2.1.1)
          tabIndex={0}
        >
          {preview.textContent}
        </pre>
      ) : (
        <p className="reference-pane__notice">{t(locale, 'referenceEmpty')}</p>
      )
  }
}

function RichDocument({ html, locale }: { html: string; locale: SupportedLocale }): React.JSX.Element {
  const articleRef = useRef<HTMLElement | null>(null)
  const [empty, setEmpty] = useState(false)

  useLayoutEffect(() => {
    const article = articleRef.current
    if (!article) return
    article.replaceChildren(sanitizeHtml(html))
    article.scrollTop = 0
    setEmpty(!article.textContent?.trim() && !article.querySelector('img'))
  }, [html])

  return (
    <>
      {empty ? <p className="reference-pane__notice">{t(locale, 'referenceEmpty')}</p> : null}
      <article
        className="reference-document"
        ref={articleRef}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard (WCAG 2.1.1)
        tabIndex={0}
      />
    </>
  )
}

function BookViewer({ chapters, locale }: { chapters: AttachmentChapter[]; locale: SupportedLocale }): React.JSX.Element {
  const [index, setIndex] = useState(0)
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const chapter = chapters[index]
  const title = (entry: AttachmentChapter, position: number): string =>
    entry.title || t(locale, 'bookChapterFallback', { number: String(position + 1) })

  useEffect(() => {
    setIndex(0)
  }, [chapters])

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 })
  }, [index])

  if (!chapter) {
    return <p className="reference-pane__notice">{t(locale, 'referenceEmpty')}</p>
  }

  return (
    <div className="book-view">
      <div className="reference-toolbar">
        <button
          aria-label={t(locale, 'bookPreviousChapter')}
          className="reference-toolbar__button"
          disabled={index === 0}
          onClick={() => setIndex(index - 1)}
          title={t(locale, 'bookPreviousChapter')}
          type="button"
        >
          <Icon name="chevron-left" />
        </button>
        <select
          aria-label={t(locale, 'bookChapterSelect')}
          className="reference-toolbar__select"
          onChange={(event) => setIndex(Number(event.target.value))}
          value={index}
        >
          {chapters.map((entry, position) => (
            <option key={position} value={position}>
              {title(entry, position)}
            </option>
          ))}
        </select>
        <button
          aria-label={t(locale, 'bookNextChapter')}
          className="reference-toolbar__button"
          disabled={index >= chapters.length - 1}
          onClick={() => setIndex(index + 1)}
          title={t(locale, 'bookNextChapter')}
          type="button"
        >
          <Icon name="chevron-right" />
        </button>
      </div>
      <div className="book-view__chapter" ref={bodyRef}>
        <RichDocument html={chapter.htmlContent} locale={locale} />
      </div>
    </div>
  )
}

function SlidesViewer({ slides, locale }: { slides: AttachmentSlide[]; locale: SupportedLocale }): React.JSX.Element {
  if (slides.length === 0) {
    return <p className="reference-pane__notice">{t(locale, 'referenceEmpty')}</p>
  }
  return (
    <ol className="slides-view">
      {slides.map((slide, index) => (
        <li className="slides-view__slide" key={index}>
          <span className="slides-view__number">{t(locale, 'slideNumber', { number: String(index + 1) })}</span>
          {slide.title ? <h3>{slide.title}</h3> : null}
          {slide.paragraphs.length > 0 ? (
            slide.paragraphs.map((paragraph, position) => <p key={position}>{paragraph}</p>)
          ) : !slide.title ? (
            <p className="slides-view__empty">{t(locale, 'slideEmpty')}</p>
          ) : null}
        </li>
      ))}
    </ol>
  )
}
