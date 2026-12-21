import type { PackIssue, PackIssueCode } from './validate'

export type Json = Record<string, unknown>

export const LOCAL_ID = /^[a-z][a-z0-9-]*$/

export function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Reads fields of parsed JSON and records every problem it meets, instead of stopping at the first one. */
export class Collector {
  readonly issues: PackIssue[] = []

  add(code: PackIssueCode, path: string, detail?: string): void {
    this.issues.push(detail === undefined ? { code, path } : { code, path, detail })
  }

  string(object: Json, key: string, path: string, optional = false): string | undefined {
    const value = object[key]
    if (value === undefined) {
      if (!optional) this.add('missing-field', `${path}/${key}`)
      return undefined
    }
    if (typeof value !== 'string' || (!optional && value.trim() === '')) {
      this.add('wrong-type', `${path}/${key}`, 'string')
      return undefined
    }
    return value
  }

  number(object: Json, key: string, path: string, optional = false): number | undefined {
    const value = object[key]
    if (value === undefined) {
      if (!optional) this.add('missing-field', `${path}/${key}`)
      return undefined
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      this.add('wrong-type', `${path}/${key}`, 'number')
      return undefined
    }
    return value
  }

  array(object: Json, key: string, path: string, optional = false): unknown[] | undefined {
    const value = object[key]
    if (value === undefined) {
      if (!optional) this.add('missing-field', `${path}/${key}`)
      return undefined
    }
    if (!Array.isArray(value)) {
      this.add('wrong-type', `${path}/${key}`, 'array')
      return undefined
    }
    return value
  }

  object(object: Json, key: string, path: string, optional = false): Json | undefined {
    const value = object[key]
    if (value === undefined) {
      if (!optional) this.add('missing-field', `${path}/${key}`)
      return undefined
    }
    if (!isObject(value)) {
      this.add('wrong-type', `${path}/${key}`, 'object')
      return undefined
    }
    return value
  }

  oneOf(value: string | undefined, allowed: readonly string[], path: string): void {
    if (value !== undefined && !allowed.includes(value)) this.add('unknown-value', path, value)
  }

  /** A number between `min` and `max`, both included. */
  range(object: Json, key: string, path: string, min: number, max: number): void {
    const value = this.number(object, key, path, true)
    if (value !== undefined && (value < min || value > max))
      this.add('unknown-value', `${path}/${key}`, String(value))
  }

  boolean(object: Json, key: string, path: string): void {
    if (object[key] !== undefined && typeof object[key] !== 'boolean')
      this.add('wrong-type', `${path}/${key}`, 'boolean')
  }

  matching(object: Json, key: string, path: string, pattern: RegExp): void {
    const value = this.string(object, key, path, true)
    if (value !== undefined && !pattern.test(value))
      this.add('unknown-value', `${path}/${key}`, value)
  }

  /** Records ids in `seen`, reporting repeats and badly formed ids. */
  id(object: Json, path: string, seen: Set<string>): string | undefined {
    const id = this.string(object, 'id', path)
    if (id === undefined) return undefined
    if (!LOCAL_ID.test(id)) this.add('invalid-id', `${path}/id`, id)
    if (seen.has(id)) this.add('duplicate-id', `${path}/id`, id)
    seen.add(id)
    return id
  }

  /** Each entry of an optional array that must hold objects. */
  objects(object: Json, key: string, path: string, optional = false): [Json, string][] {
    const items = this.array(object, key, path, optional) ?? []
    const result: [Json, string][] = []
    items.forEach((item, index) => {
      const itemPath = `${path}/${key}/${index}`
      if (isObject(item)) result.push([item, itemPath])
      else this.add('wrong-type', itemPath, 'object')
    })
    return result
  }
}
