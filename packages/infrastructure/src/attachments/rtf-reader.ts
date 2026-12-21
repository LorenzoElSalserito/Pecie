/**
 * Extracts the readable text of an RTF document: paragraphs and line breaks are kept; font, colour,
 * style and list tables, document info, pictures, headers, footers and every `\*` destination are skipped.
 * Hex escapes are decoded with the document's ANSI code page and `\uN` with its `\ucN` fallback count.
 */

/** Destinations whose content is not body text. */
const SKIPPED_DESTINATIONS = new Set([
  'fonttbl', 'colortbl', 'stylesheet', 'info', 'pict', 'object', 'header', 'headerl', 'headerr', 'headerf',
  'footer', 'footerl', 'footerr', 'footerf', 'listtable', 'listoverridetable', 'rsidtbl', 'generator',
  'themedata', 'colorschememapping', 'latentstyles', 'datastore', 'xmlnstbl', 'filetbl', 'revtbl',
  'mmathPr', 'pgdsctbl', 'fldinst', 'shppict', 'nonshppict', 'bkmkstart', 'bkmkend', 'field-instruction'
])

const SYMBOLS: Readonly<Record<string, string>> = {
  par: '\n',
  line: '\n',
  sect: '\n',
  page: '\n',
  row: '\n',
  tab: '\t',
  cell: '\t',
  emdash: '\u2014',
  endash: '\u2013',
  bullet: '\u2022',
  lquote: '\u2018',
  rquote: '\u2019',
  ldblquote: '\u201C',
  rdblquote: '\u201D',
  emspace: '\u2003',
  enspace: '\u2002',
  qmspace: '\u2005'
}

type GroupState = { skip: boolean; unicodeSkip: number }

export function readRtfText(source: string): string {
  let decoder = createDecoder(1252)
  const stack: GroupState[] = []
  let state: GroupState = { skip: false, unicodeSkip: 1 }
  let output = ''
  let pendingBytes: number[] = []
  let skipFallback = 0

  const flushBytes = (): void => {
    if (pendingBytes.length > 0) {
      if (!state.skip) {
        output += decoder.decode(Uint8Array.from(pendingBytes))
      }
      pendingBytes = []
    }
  }
  const emit = (text: string): void => {
    flushBytes()
    if (!state.skip) {
      output += text
    }
  }

  let index = 0
  while (index < source.length) {
    const char = source[index]!

    if (char === '{') {
      flushBytes()
      stack.push(state)
      state = { ...state }
      skipFallback = 0
      index += 1
      // `{\*\destination ...}` marks an optional destination: readers that do not know it must skip it.
      if (source.startsWith('\\*', index)) {
        state.skip = true
      }
      continue
    }
    if (char === '}') {
      flushBytes()
      state = stack.pop() ?? { skip: false, unicodeSkip: 1 }
      skipFallback = 0
      index += 1
      continue
    }
    if (char === '\r' || char === '\n') {
      index += 1
      continue
    }
    if (char !== '\\') {
      if (skipFallback > 0) {
        skipFallback -= 1
      } else {
        emit(char)
      }
      index += 1
      continue
    }

    // Control symbol or control word.
    const next = source[index + 1] ?? ''
    if (next === "'") {
      const byte = Number.parseInt(source.slice(index + 2, index + 4), 16)
      index += 4
      if (skipFallback > 0) {
        skipFallback -= 1
      } else if (!Number.isNaN(byte)) {
        pendingBytes.push(byte)
      }
      continue
    }
    if (!/[a-z]/i.test(next)) {
      index += 2
      if (next === '~') emit('\u00A0')
      else if (next === '_') emit('\u2011')
      else if (next === '\\' || next === '{' || next === '}') emit(next)
      else if (next === '\n' || next === '\r') emit('\n')
      continue
    }

    const match = /^\\([a-z]{1,32})(-?\d{1,10})? ?/i.exec(source.slice(index, index + 48))
    if (!match) {
      index += 1
      continue
    }
    index += match[0].length
    const word = match[1]!
    const parameter = match[2] === undefined ? null : Number(match[2])

    if (SKIPPED_DESTINATIONS.has(word)) {
      flushBytes()
      state.skip = true
      continue
    }
    if (word === 'ansicpg' && parameter !== null) {
      decoder = createDecoder(parameter)
      continue
    }
    if (word === 'uc' && parameter !== null) {
      state.unicodeSkip = Math.max(0, parameter)
      continue
    }
    if (word === 'u' && parameter !== null) {
      emit(String.fromCharCode(parameter < 0 ? parameter + 65536 : parameter))
      skipFallback = state.unicodeSkip
      continue
    }
    const symbol = SYMBOLS[word]
    if (symbol) {
      emit(symbol)
    }
  }
  flushBytes()

  return output
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function createDecoder(codePage: number): TextDecoder {
  try {
    return new TextDecoder(`windows-${codePage}`)
  } catch {
    return new TextDecoder('windows-1252')
  }
}
