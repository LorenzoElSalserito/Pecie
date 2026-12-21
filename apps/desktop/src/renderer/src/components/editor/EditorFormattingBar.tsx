import type { ProjectTextStyle, SupportedLocale } from '@pecie/schemas'
import { FONT_CATALOG, FONT_CATEGORIES, fontFamilyStack } from '@pecie/schemas'
import { Button, Icon, TextField, Tooltip } from '@pecie/ui'

import { t } from '../../i18n'
import type { FormattingActionDefinition } from './types'

export type EditorFormattingBarProps = {
  locale: SupportedLocale
  groups: { core: FormattingActionDefinition[]; insert: FormattingActionDefinition[] }
  /** Accessible name and tooltip for an action: label plus keyboard shortcut when there is one. */
  describe: (entry: FormattingActionDefinition) => string
  onAction: (entry: FormattingActionDefinition) => void
  /** Gives the selected text a font of the catalog, or back the default font (`null`). */
  onFont: (fontId: string | null) => void
  /** The named styles of the packs added to the project; without any, there is no menu for them. */
  styles: readonly ProjectTextStyle[]
  /** Gives the paragraph or the selected words a named style, or takes it away (`null`). */
  onStyle: (style: ProjectTextStyle | null) => void
}

const DEFAULT_FONT_OPTION = 'default'
/** No style has an id like this one: a pack's ids are words. */
const NO_STYLE_OPTION = '-'

function StyleMenu({ locale, styles, onStyle }: Pick<EditorFormattingBarProps, 'locale' | 'styles' | 'onStyle'>): React.JSX.Element {
  const packs = [...new Set(styles.map((style) => style.packTitle))]
  return (
    <select
      aria-label={t(locale, 'markdownStyle')}
      className="editor-formatting-bar__font"
      data-testid="editor-style-select"
      onChange={(event) => {
        const choice = event.target.value
        event.target.value = ''
        if (choice) onStyle(styles.find((style) => style.id === choice) ?? null)
      }}
      title={t(locale, 'markdownStyle')}
      value=""
    >
      <option disabled hidden value="">
        {t(locale, 'markdownStyle')}
      </option>
      <option value={NO_STYLE_OPTION}>{t(locale, 'markdownStyleNone')}</option>
      {packs.flatMap((pack) =>
        (['paragraph', 'text'] as const).map((kind) => {
          const entries = styles.filter((style) => style.packTitle === pack && style.kind === kind)
          const label = t(locale, `markdownStyleKind_${kind}`)
          return entries.length > 0 ? (
            <optgroup key={`${pack}-${kind}`} label={packs.length > 1 ? `${pack}: ${label}` : label}>
              {entries.map((style) => (
                <option key={style.id} value={style.id}>
                  {style.name}
                </option>
              ))}
            </optgroup>
          ) : null
        })
      )}
    </select>
  )
}

/** Row 2 of the editor sheet: the writing-assistance toolbar, grouped in text and insert actions. */
export function EditorFormattingBar({ locale, groups, describe, onAction, onFont, styles, onStyle }: EditorFormattingBarProps): React.JSX.Element {
  return (
    <div className="editor-formatting-bar" id="editor-markdown-tools">
      {(['core', 'insert'] as const).map((groupKey) => (
        <div className="editor-formatting-bar__group" key={groupKey}>
          <span className="editor-formatting-bar__label">{t(locale, groupKey === 'core' ? 'formattingGroupCore' : 'formattingGroupInsert')}</span>
          <div className="editor-formatting-bar__chips" aria-label={t(locale, 'markdownAssist')} role="toolbar">
            {groups[groupKey].map((entry) => (
              <Tooltip content={describe(entry)} key={entry.action} placement="bottom">
                <button aria-label={describe(entry)} className="format-chip" onClick={() => onAction(entry)} type="button">
                  <Icon className="format-chip__icon" name={entry.icon} />
                </button>
              </Tooltip>
            ))}
            {groupKey === 'core' ? (
              <select
                aria-label={t(locale, 'markdownFont')}
                className="editor-formatting-bar__font"
                data-testid="editor-font-select"
                onChange={(event) => {
                  const choice = event.target.value
                  event.target.value = ''
                  if (choice) onFont(choice === DEFAULT_FONT_OPTION ? null : choice)
                }}
                title={t(locale, 'markdownFont')}
                value=""
              >
                <option disabled hidden value="">
                  {t(locale, 'markdownFont')}
                </option>
                <option value={DEFAULT_FONT_OPTION}>{t(locale, 'markdownFontDefault')}</option>
                {FONT_CATEGORIES.map((category) => (
                  <optgroup key={category} label={t(locale, `fontCategory_${category}`)}>
                    {FONT_CATALOG.filter((font) => font.category === category).map((font) => (
                      <option key={font.id} style={{ fontFamily: fontFamilyStack(font) }} value={font.id}>
                        {font.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            ) : null}
            {groupKey === 'core' && styles.length > 0 ? <StyleMenu locale={locale} onStyle={onStyle} styles={styles} /> : null}
          </div>
        </div>
      ))}
    </div>
  )
}

export type EditorTableDialogProps = {
  locale: SupportedLocale
  rows: number
  columns: number
  onRowsChange: (rows: number) => void
  onColumnsChange: (columns: number) => void
  onCancel: () => void
  onInsert: () => void
}

/** Inline card that asks for the table size before inserting a Markdown table. */
export function EditorTableDialog({ locale, rows, columns, onRowsChange, onColumnsChange, onCancel, onInsert }: EditorTableDialogProps): React.JSX.Element {
  return (
    <section className="context-card context-card--soft">
      <div className="section-heading section-heading--compact">
        <h3>{t(locale, 'markdownTableDialogTitle')}</h3>
      </div>
      <div className="field-grid">
        <TextField label={t(locale, 'markdownTableRows')} max={20} min={1} onChange={(event) => onRowsChange(Number(event.target.value) || 1)} type="number" value={rows} />
        <TextField label={t(locale, 'markdownTableColumns')} max={10} min={1} onChange={(event) => onColumnsChange(Number(event.target.value) || 1)} type="number" value={columns} />
      </div>
      <div className="dialog-actions dialog-actions--inline">
        <Button onClick={onCancel} size="sm" type="button" variant="ghost">
          {t(locale, 'cancel')}
        </Button>
        <Button onClick={onInsert} size="sm" type="button">
          {t(locale, 'insertTable')}
        </Button>
      </div>
    </section>
  )
}
