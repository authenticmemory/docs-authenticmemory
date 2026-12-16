# Authentic Memory docs
See [docs.authenticmemory.org](https://docs.authenticmemory.org)

## How it works

The manual is written in Markdown under [content/](content/). A small build script turns it
into static HTML in [docs/](docs/), which is the complete, self-contained site: open
`docs/index.html` straight from disk, or serve the folder from any static host.

For this repo and online manual we are using GitHub Pages which publishes from the `/docs` directory.

```sh
npm install      # once: installs the build tools and enables the pre-commit hook
npm run build    # rebuild the HTML
npm run watch    # rebuild whenever a file changes
```

Every commit runs the build through the pre-commit hook and adds the result, so the
HTML never falls behind the Markdown.

## Writing pages

- **A page** is a `.md` file. Its first `# Heading` is its title in the navigation.
- **A section** is a folder. Its `index.md` is the section's own page; folders can nest.
- **Sub-pages of a page**: add `subpages: folder-name` to a page's front matter, and the pages
  in that sibling folder appear under it in the navigation.
- **A file shown in a page**: an empty code block that opens with ` ```json file=schema.json `
  is filled at build time with the file of that name next to the page.
- **Order** comes from the numeric prefix: `01-installation.md`, `02-configuration.md`.
  The prefix is dropped from the URL, so pages can be reordered without breaking links.
- **Images** and other files go in `content/` next to the pages that use them.
- **Figures** (`.svg`) on the pages listed under `figures` in `manual.config.json` are tied to
  the section they appear in, plus any sections listed there for them. When that text or the
  figure changes, the build warns and the commit stops until you have reviewed the figure:

  ```sh
  npm run figures                # list the figures to review
  npm run figures:ok fig-07b     # confirm one, after updating it if needed
  ```

  Then stage `tools/figures.lock.json` with your change. An SVG in the page's `assets/`
  folder that the page does not show also stops the commit.
- **Links** between pages point at the Markdown file (`../02-guides/01-authentication.md`).
  They work on GitHub as written and are converted to `.html` in the built site.
- **Version and date** go in YAML front matter at the very top of the file. They are shown
  in fine print at the end of the page's `## Status` section, or at the foot of the page
  when it has no such section. Section pages (`index.md`) carry no version or date. Update them by hand when a page changes.

  ```md
  ---
  version: 0.1
  modified: 2026-12-01
  ---
  # Page title
  ```

  The "Last modified" text links to the file's commit history on GitHub (the repository
  address is `sourceHistory` in `manual.config.json`).

  Front matter is flat `key: value` lines. To show another field, add it to the page and
  list it with its label under `pageMeta` in `manual.config.json`; fields not listed there
  are ignored by the build.
- **`content/index.md`** is the home page.
- **Do not edit anything in `docs/`**. It is emptied and regenerated on every build
  (only a `CNAME` file is kept). The look and
  behaviour live in [tools/theme/](tools/theme/), including the header logo; the logo's link
  and the title shown in browser tabs are in `manual.config.json`.
