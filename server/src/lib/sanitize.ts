/** Plain-text sanitiser for visitor input: removes tags, control characters and collapses whitespace. */
export function cleanText(input: string, { multiline = false }: { multiline?: boolean } = {}): string {
  let s = input.normalize('NFC').replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
  s = multiline ? s.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/[ \t]+/g, ' ') : s.replace(/\s+/g, ' ')
  return s.trim()
}
