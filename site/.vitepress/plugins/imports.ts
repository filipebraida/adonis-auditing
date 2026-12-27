import { fileURLToPath } from 'node:url'

import { normalizePath, type Plugin } from 'vite'

const SITE = normalizePath(fileURLToPath(new URL('../../', import.meta.url)))
const SHARED = /^(vue|@vue\/[^/]+)(\/|$)/

/**
 * The pages and the linked package live outside site/, where these imports
 * would find no Vue, or a second copy of it. They resolve from site/ instead.
 */
export function fromSite(): Plugin {
  return {
    name: 'docs:from-site',
    enforce: 'pre',
    // Vite looks for Vue from docs/ too, and packs it in the server build when it is not there.
    config: () => ({ ssr: { external: ['vue', 'vue/server-renderer'] } }),
    resolveId(id, importer) {
      if (!importer || importer.startsWith(SITE) || !SHARED.test(id)) return
      return this.resolve(id, SITE + 'package.json', { skipSelf: true })
    },
  }
}
