import { useDeferredValue, useMemo, useState } from 'react'

import { SearchInput } from '@pecie/ui'
import type { SupportedLocale } from '@pecie/schemas'

import { getManual, manualPlainText, manualTextParts } from '../../manual'
import { MANUAL_CHAPTERS, type ManualTopicId } from '../../manual/structure'

/** Folds case and accents, so “esportazione” matches “Esportazione” and “é” matches “e”. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase()
}

function ManualText({
  locale,
  text
}: {
  locale: SupportedLocale
  text: string
}): React.JSX.Element {
  return (
    <>
      {manualTextParts(locale, text).map((part, index) =>
        part.kind === 'ui' ? (
          <span className="manual-ui-label" key={index}>
            {part.text}
          </span>
        ) : (
          part.text
        )
      )}
    </>
  )
}

function scrollToChapter(id: string): void {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const heading = document.getElementById(`manual-chapter-${id}`)
  heading?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  heading?.focus({ preventScroll: true })
}

/** The user manual: every function of Pecie, by chapter, in the interface language. */
export function ManualSection({ locale }: { locale: SupportedLocale }): React.JSX.Element {
  const manual = getManual(locale)
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)

  // The searchable text of each topic, with control names already in the interface language.
  const searchIndex = useMemo(
    () =>
      new Map(
        (
          Object.entries(manual.topics) as [ManualTopicId, (typeof manual.topics)[ManualTopicId]][]
        ).map(([id, topic]) => [
          id,
          fold(
            [topic.title, topic.summary, ...topic.steps, ...topic.tips]
              .map((text) => manualPlainText(locale, text))
              .join(' ')
          )
        ])
      ),
    [locale, manual]
  )

  const terms = fold(deferredQuery).split(/\s+/).filter(Boolean)
  const searching = terms.length > 0
  const chapters = MANUAL_CHAPTERS.map((chapter) => ({
    id: chapter.id,
    ...manual.chapters[chapter.id],
    topics: chapter.topics.filter((topic) =>
      terms.every((term) => searchIndex.get(topic)?.includes(term))
    )
  })).filter((chapter) => chapter.topics.length > 0)

  return (
    <div className="dialog-form manual">
      <section className="context-card context-card--soft guide-intro">
        <p>{manual.intro}</p>
        <SearchInput
          label={manual.searchLabel}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={manual.searchLabel}
          value={query}
        />
      </section>

      {searching ? null : (
        <nav aria-label={manual.chaptersLabel} className="manual-toc">
          {MANUAL_CHAPTERS.map((chapter) => (
            <button
              className="manual-toc__item"
              key={chapter.id}
              onClick={() => scrollToChapter(chapter.id)}
              type="button"
            >
              {manual.chapters[chapter.id].title}
            </button>
          ))}
        </nav>
      )}

      {/* Always present, so screen readers announce the empty result when it appears. */}
      <p className={chapters.length === 0 ? 'manual-empty' : 'sr-only'} role="status">
        {chapters.length === 0 ? manual.searchEmpty : ''}
      </p>
      {chapters.map((chapter) => (
        <section
          aria-labelledby={`manual-chapter-${chapter.id}`}
          className="guide-section manual-chapter"
          key={chapter.id}
        >
          <div className="guide-section__header">
            <h3 id={`manual-chapter-${chapter.id}`} tabIndex={-1}>
              {chapter.title}
            </h3>
            <p>{chapter.intro}</p>
          </div>
          <div className="manual-topics">
            {chapter.topics.map((id) => {
              const topic = manual.topics[id]
              return (
                // While searching, every match is open: the reader is looking for the answer, not the list.
                <details
                  className="manual-topic"
                  data-topic={id}
                  key={`${id}-${searching}`}
                  open={searching || undefined}
                >
                  <summary className="manual-topic__summary">
                    <span className="manual-topic__title">{topic.title}</span>
                    <span className="manual-topic__lead">
                      <ManualText locale={locale} text={topic.summary} />
                    </span>
                  </summary>
                  <div className="manual-topic__body">
                    <h4>{manual.stepsHeading}</h4>
                    <ol className="manual-topic__steps">
                      {topic.steps.map((step) => (
                        <li key={step}>
                          <ManualText locale={locale} text={step} />
                        </li>
                      ))}
                    </ol>
                    {topic.tips.length > 0 ? (
                      <>
                        <h4>{manual.tipsHeading}</h4>
                        <ul className="manual-topic__tips">
                          {topic.tips.map((tip) => (
                            <li key={tip}>
                              <ManualText locale={locale} text={tip} />
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : null}
                  </div>
                </details>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
