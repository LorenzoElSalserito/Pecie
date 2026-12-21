/**
 * Limits of the read-only spreadsheet preview, shared by the main-process reader that applies them
 * and the viewer that tells the reader when a sheet was cut.
 */
export const ATTACHMENT_SHEET_LIMITS = {
  rows: 2000,
  columns: 100
} as const
