import { defineConfig, type DefaultTheme } from 'vitepress'

import { frameworkBlocks } from './plugins/framework'
import { fromSite } from './plugins/imports'
import { outsideLinks } from './plugins/links'
import { writeLlms } from './plugins/llms'
import { slug } from './plugins/slug'
import { codeTheme } from './theme/code'
import { FRAMEWORK_SCRIPT } from './theme/framework'

const REPO = 'filipebraida/adonis-auditing'
const BASE = '/adonis-auditing/'
const SITE = `https://filipe.braida.com.br${BASE}`

type Link = [text: string, page: string]

const group = (text: string, links: Link[]): DefaultTheme.SidebarItem => ({
  text,
  items: links.map(([label, link]) => ({ text: label, link })),
})

export default defineConfig({
  srcDir: '../docs',
  base: BASE,
  cleanUrls: true,
  lang: 'en',
  title: 'adonis-auditing',
  description:
    'Records who changed what in the Lucid models of an AdonisJS app, with masks, custom events and history.',
  sitemap: { hostname: SITE },
  head: [['script', {}, FRAMEWORK_SCRIPT]],
  transformHead: ({ page }) =>
    page === 'index.md' || page === '404.md'
      ? []
      : [['link', { rel: 'alternate', type: 'text/markdown', href: SITE + page }]],
  buildEnd: (config) =>
    writeLlms(config, {
      repo: REPO,
      notes: [
        'The npm package is @filipebraida/adonis-auditing, for AdonisJS 7 with Lucid 22.',
        'Start with Getting started: from the install to reading the history of a record.',
        'Every option is in the page Configuration, under Reference.',
        'From version 2.1.0 on, the npm package ships these pages and a skill: node_modules/@filipebraida/adonis-auditing/skills/adonis-auditing/SKILL.md',
      ].join('\n'),
    }),
  markdown: {
    theme: codeTheme,
    anchor: { slugify: slug },
    config: (md) => {
      frameworkBlocks(md)
      outsideLinks(md, REPO)
    },
  },
  vite: {
    plugins: [fromSite()],
  },
  themeConfig: {
    search: { provider: 'local' },
    outline: { level: [2, 3], label: 'On this page' },
    editLink: {
      pattern: `https://github.com/${REPO}/edit/main/docs/:path`,
      text: 'Edit on GitHub',
    },
    footer: {
      message: 'MIT license',
      copyright: 'For AdonisJS 7 with Lucid 22',
    },
    nav: [
      { text: 'Docs', link: '/start/getting-started', activeMatch: '^/(?!reference/|changelog|$)' },
      { text: 'Reference', link: '/reference/configuration', activeMatch: '^/reference/' },
      { text: 'Changelog', link: '/changelog' },
      { text: 'GitHub', link: `https://github.com/${REPO}`, noIcon: true },
    ],
    sidebar: [
      group('Start', [
        ['Getting started', '/start/getting-started'],
        ['How it works', '/start/how-it-works'],
        ['For coding agents', '/start/coding-agents'],
      ]),
      group('Record', [
        ['Auditable models', '/record/models'],
        ['Custom events', '/record/custom-events'],
        ['Tags and comments', '/record/tags-and-comments'],
        ['Skip a change', '/record/skipping'],
      ]),
      group('Protect', [['Fields and masks', '/protect/fields-and-masks']]),
      group('Context', [
        ['User and metadata', '/context/user-and-metadata'],
        ['Tenant and request', '/context/tenant-and-request'],
      ]),
      group('Read', [
        ['Read the history', '/read/history'],
        ['React to a row', '/read/reacting'],
      ]),
      group('Operate', [
        ['Delete old rows', '/operate/pruning'],
        ['Troubleshooting', '/operate/troubleshooting'],
        ['Changelog', '/changelog'],
      ]),
      group('Reference', [
        ['Configuration', '/reference/configuration'],
        ['The audits table', '/reference/table'],
      ]),
    ],
  },
})
