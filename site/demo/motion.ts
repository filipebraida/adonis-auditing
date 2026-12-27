/** Lights the row that came, for a moment. */
export function highlight(row: Element | null | undefined): void {
  if (!row || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  row.animate([{ backgroundColor: 'var(--docs-line)' }, { backgroundColor: 'transparent' }], {
    id: 'row',
    duration: 1600,
    easing: 'ease-in',
  })
}
