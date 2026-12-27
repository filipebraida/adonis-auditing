# Contributing

Bug reports, reproductions and pull requests are welcome. You need Node 24:

```sh
git clone https://github.com/filipebraida/adonis-auditing.git
cd adonis-auditing
npm install
```

## The checks

```sh
npm run quick:test    # the suite, on SQLite in memory
npm test              # lint, suite and coverage
npm run typecheck
npm run build
npm run check:package # after a build: packs the package and loads it in an app of its own
```

A change of behaviour wants a test that fails without it.

## Documentation

The pages are in `docs/` and the site that shows them in `site/`, whose
[README](site/README.md) says how to run it. Each fact has one place: the README only presents
the package.

Start an example that is a whole file with a comment that names it. Every `ts` example is
compiled by `node --test tests/examples.test.ts`, in `site/`. The rows on the home come from
the package itself, by `bin/record_demo.ts`.

The package ships these pages and `skills/adonis-auditing/SKILL.md`. A change to an option or
to a limit usually changes the skill too. `npm run check:package` checks that every page they
link to is packed.

## Commits

Messages follow [Conventional Commits](https://www.conventionalcommits.org). Say why in the
body.

## Releasing

A release is a tag; `.github/workflows/release.yml` does the rest.

1. Set `version` in `package.json`, and add its section to `CHANGELOG.md`:
   `## 2.1.0 — 2026-12-27`.
2. Commit both as `chore: prepare 2.1.0`, push, and wait for the checks on `main`.
3. Tag that commit and push the tag: `git tag v2.1.0 && git push origin v2.1.0`.

By contributing you agree that your contributions are under the [MIT License](LICENSE.md).
