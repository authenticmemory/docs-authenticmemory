---
version: 0.1
modified: 2026-12-14
---
# Public website and documentation as static sites
Architectural Decision Record (ADR) **395**

## Description

Build the public website (`authenticmemory.org`) with Astro, hosted on Netlify, and the technical manual (`docs.authenticmemory.org`) as plain Markdown turned into static HTML by a small build script and published by GitHub Pages.

## Status

Accepted

## Context / Requirement Reference

Authentic Memory needs a public face (mission, partners, contact, signed tool downloads) and a manual that explains how the technology is designed, including these decision records. Neither needs a database or accounts. Both should be cheap to run, fast, and editable by people who are not web developers, and neither should share a failure domain with the proof service.

## Decision

- **Website:** **Astro** 4 with Tailwind CSS, built to static files and hosted on **Netlify**. A Netlify Function sends contact-form messages by SMTP. Before each build, a script syncs the latest signed verifier and hashing-tool releases, and another checks that the live download links are valid.
- **Documentation:** Markdown in `content/`, one file per page and one folder per section, ordered by numeric prefix. A Node build script (`tools/build.mjs`) produces the complete static site in `docs/`, which **GitHub Pages** publishes. A pre-commit hook rebuilds the HTML so it never falls behind the Markdown. Version and last-modified date sit in each page's front matter.
- **Shared look:** the website, docs and verifier use the same typefaces (Inter, Raleway, JetBrains Mono).

## Rationale

- **Static output has almost nothing to attack or maintain,** and keeps the public face available when the hosted service is not.
- **Markdown keeps the manual reviewable in pull requests** and readable directly on GitHub; links between pages point at the Markdown files and are rewritten to HTML at build time.
- **GitHub Pages** serves the docs from the same public repository that holds them (ADR-360).


## Assumptions

- Netlify and GitHub Pages remain free or low-cost for this traffic.
- Contributors to the docs can run `npm install` once so the pre-commit hook works.

## Alternatives Considered

- **Serving the website from the portal application.** Not recorded as evaluated; it would tie the public site to the service's availability.
- **A documentation generator** such as MkDocs or Docusaurus. Not recorded as evaluated; the manual uses its own small build script instead.
