export type Format = 'plain' | 'i18next' | 'icu' | 'arb'
export type Catalog = { [key: string]: string | Catalog | CatalogArray }
export type CatalogArray = Array<string | Catalog | CatalogArray>
export interface Options {
  format?: Format
  /** Alias for format: 'icu'. */
  icu?: boolean
}
export interface Location {
  side: 'source' | 'translation'
  /** One-based line and UTF-16 column. */
  line: number
  column: number
  /** Zero-based UTF-16 offset and selection length. */
  offset: number
  length: number
}
export type Rule =
  | 'arb-type' | 'arb-locale' | 'arb-orphan'
  | 'duplicate-key' | 'missing' | 'extra' | 'expected-string' | 'expected-array'
  | 'expected-object' | 'empty' | 'placeholder' | 'bidi-pair' | 'bidi-override'
  | 'missing-plural' | 'icu-syntax' | 'icu-arguments' | 'icu-plural-fallback'
  | 'icu-missing-case' | 'icu-extra-case'
export interface Issue {
  path: string
  severity: 'warning' | 'error'
  code: Rule
  branch?: string[]
  expected?: string[]
  actual?: string[]
  reason?: string
  position?: {offset: number, line: number, column: number}
  side?: Location['side']
  category?: string
  firstLine?: number
}
export interface LocatedIssue extends Issue { location: Location, sourceLocation?: Location }
export const formats: readonly Format[]
export function audit(source: Catalog, target: Catalog, options?: Options): Issue[]
export function inspect(source: string, translation: string, options?: Options): LocatedIssue[]
