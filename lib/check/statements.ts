/**
 * Right of reply, maintained by hand under the corrections policy (/corrections).
 * Add a company's statement exactly as received, and suppress any "possible match" signal
 * a company has shown to be wrong. Keys are 8-character company numbers.
 */
export type CompanyStatement = { text: string; received: string }

export const STATEMENTS: Record<string, CompanyStatement> = {}

/** Signal ids to hide for a company, e.g. { '01234567': ['disq', 'food-low'] }. */
export const SUPPRESSED: Record<string, string[]> = {}
