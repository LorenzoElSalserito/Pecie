import type { ProjectTextStyle, TextStyleBorder, TextStyleLook } from '@pecie/schemas'

/**
 * Pandoc filters, in Lua, that carry the named styles into the formats where a class alone means nothing. A look
 * goes on each paragraph of a block; lists and quotations inside it keep their own.
 */

/** Every byte that is not a letter or a digit is escaped, so no text can end the string. */
const lua = (text: string): string =>
  `"${[...Buffer.from(text, 'utf8')].map((byte) => (/[A-Za-z0-9 ]/.test(String.fromCharCode(byte)) ? String.fromCharCode(byte) : `\\${String(byte).padStart(3, '0')}`)).join('')}"`

const table = (entries: [string, Record<string, string | boolean>][]): string =>
  `{\n${entries
    .map(
      ([id, fields]) =>
        `  [${lua(id)}] = { ${Object.entries(fields)
          .map(([key, value]) => `${key} = ${typeof value === 'string' ? lua(value) : value}`)
          .join(', ')} }`
    )
    .join(',\n')}\n}\n`

const FIND_STYLE = `
local function style_of(element, kind)
  for _, class in ipairs(element.classes) do
    local style = styles[class]
    if style and style.kind == kind then return style end
  end
end
`

/** Runs `change` on each paragraph of a block, also inside a part with its own font. */
const EACH_PARAGRAPH = `
local function each_paragraph(blocks, style, change)
  local result = pandoc.List()
  for _, block in ipairs(blocks) do
    if block.t == "Para" or block.t == "Plain" then
      result:extend(change(block, style))
    elseif block.t == "Div" and not style_of(block, "paragraph") then
      block.content = each_paragraph(block.content, style, change)
      result:insert(block)
    else
      result:insert(block)
    end
  end
  return result
end
`

const UPPERCASE = `
local function in_capitals(content)
  return content:walk({ Str = function(text) return pandoc.Str(pandoc.text.upper(text.text)) end })
end
`

/** Names the styles in DOCX and ODT documents. */
export function documentStyleFilter(styles: readonly ProjectTextStyle[], names: Record<string, string>): string {
  return `local styles = ${table(styles.map((style) => [style.id, { kind: style.kind, name: names[style.id] ?? style.name }]))}${FIND_STYLE}${EACH_PARAGRAPH}
local function named(block, style)
  return { pandoc.Div({ pandoc.Para(block.content) }, pandoc.Attr("", {}, { ["custom-style"] = style.name })) }
end
return { {
  Div = function(element)
    local style = style_of(element, "paragraph")
    if style then return each_paragraph(element.content, style, named) end
  end,
  Span = function(element)
    local style = style_of(element, "text")
    if not style then return nil end
    element.attributes["custom-style"] = style.name
    return element
  end
} }
`
}

/** Puts a stylesheet at the beginning of an HTML page. */
export function htmlStyleFilter(css: string): string {
  return `function Pandoc(document)
  document.blocks:insert(1, pandoc.RawBlock("html", ${lua(`<style>\n${css}</style>`)}))
  return document
end
`
}

const twips = (millimetres: number): number => Math.round((millimetres * 1440) / 25.4)

function rtfText(look: TextStyleLook): string {
  return [
    look.fontWeight === undefined ? '' : look.fontWeight >= 600 ? '\\b ' : '\\b0 ',
    look.italic === undefined ? '' : look.italic ? '\\i ' : '\\i0 ',
    look.uppercase ? '\\caps ' : '',
    look.fontSize === undefined ? '' : `\\fs${Math.round(look.fontSize * 2)} `,
    look.letterSpacing === undefined ? '' : `\\expndtw${Math.round(look.letterSpacing * 20)} `
  ].join('')
}

function rtfParagraph(look: TextStyleLook): string {
  const align = { left: '\\ql', center: '\\qc', right: '\\qr', justify: '\\qj' }[look.align ?? 'left']
  return [
    `{\\pard ${align} \\f0 `,
    `\\sb${twips(look.spaceBefore ?? 0)} \\sa${look.spaceAfter === undefined ? 180 : twips(look.spaceAfter)} `,
    `\\li${twips(look.indentLeft ?? 0)} \\ri${twips(look.indentRight ?? 0)} \\fi${twips(look.indentFirstLine ?? 0)} `,
    look.lineHeight === undefined ? '' : `\\sl${Math.round(look.lineHeight * 240)}\\slmult1 `,
    look.keepWithNext ? '\\keepn ' : '',
    look.keepTogether ? '\\keep ' : '',
    rtfText(look)
  ].join('')
}

export function rtfStyleFilter(styles: readonly ProjectTextStyle[]): string {
  return `local styles = ${table(
    styles.map(({ id, kind, look }) => [
      id,
      { kind, open: kind === 'paragraph' ? rtfParagraph(look) : `{${rtfText(look)}` }
    ])
  )}${FIND_STYLE}${EACH_PARAGRAPH}
-- Pandoc writes the paragraph; only its opening, which carries the layout, is replaced.
local function styled(block, style)
  local text = pandoc.write(pandoc.Pandoc({ pandoc.Para(block.content) }), "rtf")
  local changed = text:gsub("^%s*{\\\\pard .-\\\\fi%-?%d+ ", function() return style.open end, 1)
  return { pandoc.RawBlock("rtf", changed) }
end
return { {
  Div = function(element)
    local style = style_of(element, "paragraph")
    if style then return each_paragraph(element.content, style, styled) end
  end,
  Span = function(element)
    local style = style_of(element, "text")
    if not style then return nil end
    local result = pandoc.List({ pandoc.RawInline("rtf", style.open) })
    result:extend(element.content)
    result:insert(pandoc.RawInline("rtf", "}"))
    return result
  end
} }
`
}

const latexRgb = (color: string): string => {
  const digits = color.length === 4 ? [...color.slice(1)].map((digit) => digit + digit) : [color.slice(1, 3), color.slice(3, 5), color.slice(5, 7)]
  return digits.map((pair) => (parseInt(pair, 16) / 255).toFixed(3)).join(',')
}
const latexColor = (color: string): string => `\\@ifundefined{color}{}{\\color[rgb]{${latexRgb(color)}}}`

function latexText(look: TextStyleLook): string {
  return [
    look.fontSize === undefined ? '' : `\\fontsize{${look.fontSize}}{${(look.fontSize * (look.lineHeight ?? 1.2)).toFixed(2)}}\\selectfont`,
    look.fontWeight === undefined ? '' : look.fontWeight >= 600 ? '\\bfseries' : '\\mdseries',
    look.italic === undefined ? '' : look.italic ? '\\itshape' : '\\upshape',
    look.color ? latexColor(look.color) : ''
  ].join('')
}

function latexEnvironment(id: string, look: TextStyleLook): string {
  const stretch = ' plus 1fil'
  const centered = look.align === 'center'
  const ragged = look.align === 'left' || centered
  const pushed = look.align === 'right' || centered
  const { background, indentLeft = 0, indentRight = 0 } = look
  const rule = (border: TextStyleBorder): string => {
    const color = border.color ?? look.color
    return `{${color ? latexColor(color) : ''}\\hrule height ${border.width}mm}`
  }
  const begin = [
    '\\par',
    look.spaceBefore ? `\\vspace{${look.spaceBefore}mm}` : '',
    look.borderTop ? `\\vspace{\\parskip}${rule(look.borderTop)}\\nobreak\\vspace{1.5mm}` : '',
    // The paragraph goes in a box as wide as the lines between its indents.
    background
      ? `\\setlength{\\fboxsep}{1.5mm}\\let\\normalcolor\\relax\\setbox\\pecie@box\\hbox\\bgroup\\begin{minipage}{\\dimexpr\\linewidth-${indentLeft + indentRight}mm-2\\fboxsep\\relax}`
      : '',
    `\\setlength{\\leftskip}{${background ? 0 : indentLeft}mm${pushed ? stretch : ''}}`,
    `\\setlength{\\rightskip}{${background ? 0 : indentRight}mm${ragged ? stretch : ''}}`,
    pushed ? '\\setlength{\\parfillskip}{0pt}' : '',
    look.indentFirstLine === undefined ? '' : `\\setlength{\\parindent}{${look.indentFirstLine}mm}`,
    look.keepTogether ? '\\interlinepenalty=10000' : '',
    latexText(look)
  ].join('')
  const end = [
    '\\par',
    background
      ? `\\end{minipage}\\egroup\\noindent\\hspace*{${indentLeft}mm}\\@ifundefined{colorbox}{\\usebox{\\pecie@box}}{\\colorbox[rgb]{${latexRgb(background)}}{\\usebox{\\pecie@box}}}\\par`
      : '',
    look.borderBottom ? `\\nobreak\\vspace{1.5mm}${rule(look.borderBottom)}` : '',
    look.keepWithNext ? '\\nobreak' : '',
    look.spaceAfter ? `\\vspace{${look.spaceAfter}mm}` : '',
    look.keepWithNext ? '\\nobreak' : ''
  ].join('')
  return `\\@ifundefined{pecie-${id}}{\\newenvironment{pecie-${id}}{${begin}}{${end}}}{}`
}

/** A background behind words would keep the line from breaking there; without it, light words must not stay light. */
const wordsLook = (look: TextStyleLook): TextStyleLook => (look.background ? { ...look, color: undefined } : look)

/** Definitions a template can replace with its own, which come first. */
function latexDefinitions(styles: readonly ProjectTextStyle[]): string {
  return [
    '\\makeatletter',
    '\\@ifundefined{pecie@box}{\\newsavebox{\\pecie@box}}{}',
    ...styles.map(({ id, kind, look }) =>
      kind === 'paragraph'
        ? latexEnvironment(id, look)
        : `\\@ifundefined{pecie-${id}}{\\expandafter\\newcommand\\csname pecie-${id}\\endcsname[1]{{${latexText(wordsLook(look))}#1}}}{}`
    ),
    '\\makeatother'
  ].join('\n')
}

export function latexStyleFilter(styles: readonly ProjectTextStyle[]): string {
  return `local styles = ${table(styles.map(({ id, kind, look }) => [id, { kind, id, capitals: look.uppercase === true }]))}${FIND_STYLE}${EACH_PARAGRAPH}${UPPERCASE}
local function styled(block, style)
  local content = style.capitals and in_capitals(block.content) or block.content
  return {
    pandoc.RawBlock("latex", "\\\\begin{pecie-" .. style.id .. "}"),
    pandoc.Para(content),
    pandoc.RawBlock("latex", "\\\\end{pecie-" .. style.id .. "}")
  }
end
return { {
  Div = function(element)
    local style = style_of(element, "paragraph")
    if style then return each_paragraph(element.content, style, styled) end
  end,
  Span = function(element)
    local style = style_of(element, "text")
    if not style then return nil end
    local result = pandoc.List({ pandoc.RawInline("latex", "\\\\csname pecie-" .. style.id .. "\\\\endcsname{") })
    result:extend(style.capitals and in_capitals(element.content) or element.content)
    result:insert(pandoc.RawInline("latex", "}"))
    return result
  end,
  Pandoc = function(document)
    document.blocks:insert(1, pandoc.RawBlock("latex", ${lua(latexDefinitions(styles))}))
    return document
  end
} }
`
}
