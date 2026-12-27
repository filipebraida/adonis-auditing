# The documentation site

A [VitePress](https://vitepress.dev) site made from the pages in `../docs`. The rows on the
home page are written by the package itself, so install and build it first:

```sh
npm install && npm run build     # in the repository's root
cd site
npm install
npx playwright install chromium  # once, for the tests
npm run dev
```

`npm run build` writes the site to `.vitepress/dist`, and `npm test` checks that build: links
and headings, colours and contrast, phones, the demo, the examples of the pages, and what
agents read (`llms.txt` and the `.md` of each page, which only the build writes). A push to
`main` publishes it (`.github/workflows/docs.yml`).

## Where things are

| Path                   | What it is                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- |
| `../docs/`             | The pages, a folder per group of the menu. `index.md` is the home                                           |
| `.vitepress/config.ts` | The name, the address, the menus and the footer                                                             |
| `.vitepress/theme/`    | The look and the home's layout                                                                              |
| `.vitepress/plugins/`  | Headings with GitHub's anchors, links to files outside `docs/`, `llms.txt` and the Markdown of each page    |
| `demo/`                | The demo of the home. `record.json` comes from `../bin/record_demo.ts` before each build, and is not in git |
| `tests/pages.ts`       | The names the tests use: the package, and a page for each case                                              |
