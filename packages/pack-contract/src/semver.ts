/** The subset of semantic versioning a pack needs: `MAJOR.MINOR.PATCH` and ranges of comparators. */

export interface Version {
  major: number
  minor: number
  patch: number
}

const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const COMPARATOR = /^(>=|<=|>|<|=)?(\S+)$/

export function parseVersion(text: string): Version | null {
  const match = VERSION.exec(text)
  return match
    ? { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) }
    : null
}

export function compareVersions(a: Version, b: Version): number {
  return a.major - b.major || a.minor - b.minor || a.patch - b.patch
}

type Comparator = { operator: '>=' | '<=' | '>' | '<' | '='; version: Version }

/**
 * Parses a range such as `>=0.2.15 <0.4.0`: comparators separated by spaces, all of which must hold.
 * Returns null when the range is not valid.
 */
export function parseRange(text: string): Comparator[] | null {
  const parts = text.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return null
  const comparators: Comparator[] = []
  for (const part of parts) {
    const match = COMPARATOR.exec(part)
    const version = match ? parseVersion(match[2]) : null
    if (!match || !version) return null
    comparators.push({ operator: (match[1] ?? '=') as Comparator['operator'], version })
  }
  return comparators
}

/** Whether `version` satisfies `range`. An invalid version or range never does. */
export function satisfies(version: string, range: string): boolean {
  const parsed = parseVersion(version)
  const comparators = parseRange(range)
  if (!parsed || !comparators) return false
  return comparators.every(({ operator, version: bound }) => {
    const order = compareVersions(parsed, bound)
    switch (operator) {
      case '>=':
        return order >= 0
      case '<=':
        return order <= 0
      case '>':
        return order > 0
      case '<':
        return order < 0
      case '=':
        return order === 0
    }
  })
}
