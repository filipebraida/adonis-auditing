/** The site under test, and one page for each thing the tests need of a page. */
export const NAME = 'adonis-auditing'
export const PACKAGE = '@filipebraida/adonis-auditing'
export const BASE = `/${NAME}/`
export const SITE = `https://filipe.braida.com.br${BASE}`
export const REPO = `https://github.com/filipebraida/${NAME}`

/** The folders of `docs/`. */
export const GROUPS = ['start', 'record', 'protect', 'context', 'read', 'operate', 'reference']
/** At least this much is there: a build that lost its pages would pass the other checks. */
export const AT_LEAST = { pages: 18, links: 150, markdownLinks: 60 }

/** Has code, links and at least four sections. */
export const PAGE = 'start/getting-started'
/** The last line of the menu. */
export const LAST = { path: 'reference/table', text: 'The audits table' }
/** Links to a file outside `docs/`. */
export const LINKS_OUTSIDE = {
  path: 'start/coding-agents',
  file: 'skills/adonis-auditing/SKILL.md',
}
/** Has a heading with code in it. */
export const CODE_HEADING = { path: 'start/getting-started', id: 'read-the-history-with-audits' }
