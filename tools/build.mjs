#!/usr/bin/env node
// Builds the manual: content/**/*.md  ->  docs/**/*.html
//
//  1. Scans the content tree (folders = sections, NN- prefixes = order).
//  2. Renders every page to static HTML with the sidebar navigation baked in.
//  3. Writes the search data used by lunr.js in the browser.
//
// The output uses only relative URLs, so it works from file:// or any web host.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import MarkdownIt from 'markdown-it';
import anchor from 'markdown-it-anchor';
import { checkFigures } from './figures.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'manual.config.json'), 'utf8'));
const DOCS = path.join(ROOT, config.contentDir); // markdown sources
const OUT = path.join(ROOT, config.outDir); // generated site, never edited by hand
const KEEP = new Set(['CNAME']); // files in the output folder that survive a rebuild
const THEME = path.join(ROOT, 'tools', 'theme');

const posix = path.posix;
const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// "02-data-model.md" -> "data-model.md"
const stripOrder = (name) => name.replace(/^\d+[-_.]/, '');
// "02-data-model.md" -> "Data Model"
const humanize = (name) =>
  stripOrder(name).replace(/\.md$/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
// source path -> output path: "02-guides/01-auth.md" -> "guides/auth.html"
const toOut = (src) => src.split('/').map(stripOrder).join('/').replace(/\.md$/, '.html');

// Splits the optional YAML front matter off the top of a page:
//
//   ---
//   version: 1.2
//   modified: 2026-12-01
//   ---
//
// Only flat "key: value" lines are read, and every value is kept as text exactly
// as written (so version 1.10 stays "1.10"). Which keys are shown on the page, and
// under what label, is set by "pageMeta" in manual.config.json.
function readSource(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const m = text.match(/^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m);
  if (!m || m.index !== 0) return { meta: {}, body: text };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*)[ \t]*:[ \t]*(.*?)[ \t]*$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return { meta, body: text.slice(m[0].length) };
}

function readTitle(file, fallback) {
  const text = readSource(file).body.replace(/^(```|~~~)[\s\S]*?^\1.*$/gm, '');
  const m = text.match(/^#\s+(.+?)\s*#*$/m);
  return m ? m[1] : fallback;
}

// ---------------------------------------------------------------- scan tree

const assets = []; // non-markdown files (images etc.), copied through as-is

function scan(dir, rel = '') {
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => !e.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));

  const nodes = [];
  for (const e of entries) {
    const src = posix.join(rel, e.name);
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) {
      const children = scan(abs, src);
      const indexFile = path.join(abs, 'index.md');
      const hasIndex = fs.existsSync(indexFile);
      if (!hasIndex && !children.length) continue;
      nodes.push({
        title: hasIndex ? readTitle(indexFile, humanize(e.name)) : humanize(e.name),
        src: hasIndex ? `${src}/index.md` : null,
        id: toOut(src),
        children,
      });
    } else if (!e.name.endsWith('.md')) {
      assets.push(src);
    } else if (e.name !== 'index.md') {
      nodes.push({ title: readTitle(abs, humanize(e.name)), src, id: toOut(src), children: [] });
    }
  }
  // A page with "subpages: some-folder" in its front matter takes the pages of that
  // sibling folder as its own sub-pages, in place of a separate section for the folder.
  for (const node of nodes.filter((n) => n.src && !n.src.endsWith('/index.md'))) {
    const { subpages } = readSource(path.join(DOCS, node.src)).meta;
    if (!subpages) continue;
    const at = nodes.findIndex((n) => n.id === toOut(posix.join(rel, subpages)));
    if (at < 0) console.warn(`  warning: subpages folder "${subpages}" not found for ${node.src}`);
    else node.children = nodes.splice(at, 1)[0].children;
  }
  return nodes;
}

// ----------------------------------------------------------------- markdown

const md = new MarkdownIt({ html: true, linkify: true, typographer: true }).use(anchor);

// Rewrite relative links so "../02-guides/01-auth.md#x" points at the built page.
function rewriteUrl(href, page) {
  if (!href || /^([a-z][a-z0-9+.-]*:|\/|#)/i.test(href)) return href;
  const [, p, suffix] = href.match(/^([^?#]*)(.*)$/);
  let target;
  try {
    target = posix.normalize(posix.join(posix.dirname(page.src), decodeURI(p)));
  } catch {
    return href;
  }
  if (target.startsWith('..')) return href;
  target = target.replace(/\/$/, '');
  const abs = path.join(DOCS, target);
  if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) target = posix.join(target, 'index.md');
  else if (!fs.existsSync(abs)) console.warn(`  warning: broken link "${href}" in ${page.src}`);
  return encodeURI(posix.relative(posix.dirname(page.out), toOut(target))) + suffix;
}

const defaultRender = (tokens, idx, options, env, self) => self.renderToken(tokens, idx, options);
for (const [rule, attr] of [['link_open', 'href'], ['image', 'src']]) {
  const original = md.renderer.rules[rule] || defaultRender;
  md.renderer.rules[rule] = (tokens, idx, options, env, self) => {
    const i = tokens[idx].attrIndex(attr);
    if (i >= 0) tokens[idx].attrs[i][1] = rewriteUrl(tokens[idx].attrs[i][1], env.page);
    return original(tokens, idx, options, env, self);
  };
}
// ```mermaid blocks become diagram containers that mermaid.js renders in the browser.
// env.page.hasMermaid tells the page template to load the library.
const defaultFence = md.renderer.rules.fence;
md.renderer.rules.fence = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  // ```json file=schema.json shows a file that sits next to the page, read at build time.
  const file = token.info.match(/\sfile=(\S+)/);
  if (file) token.content = fs.readFileSync(path.join(DOCS, posix.dirname(env.page.src), file[1]), 'utf8');
  if (token.info.trim().split(/\s+/)[0] !== 'mermaid') return defaultFence(tokens, idx, options, env, self);
  env.page.hasMermaid = true;
  return `<pre class="mermaid">${md.utils.escapeHtml(token.content)}</pre>\n`;
};
// Let wide tables scroll on small screens instead of breaking the layout.
md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n';
md.renderer.rules.table_close = () => '</table></div>\n';

const toText = (html) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

// --------------------------------------------------------------------- HTML

// Every branch is rendered collapsed. Branches the reader opens are remembered for
// the browser session only (see NAV_RESTORE), so a fresh visit starts fully collapsed.
function navHtml(nodes, page, depth = 0) {
  if (!nodes.length) return '';
  const items = nodes.map((n) => {
    const current = n.src === page.src;
    const label = n.src
      ? `<a href="${esc(relUrl(page, toOut(n.src)))}"${current ? ' aria-current="page"' : ''}>${esc(n.title)}</a>`
      : `<button type="button" class="nav-label" data-nav-toggle>${esc(n.title)}</button>`;
    if (!n.children.length) return `<li><div class="nav-row">${label}</div></li>`;
    return (
      `<li data-nav-id="${esc(n.id)}"><div class="nav-row">` +
      `<button type="button" class="nav-toggle" data-nav-toggle aria-expanded="false" aria-label="Toggle ${esc(n.title)}"></button>` +
      `${label}</div>` +
      `<ul hidden>${navHtml(n.children, page, depth + 1)}</ul></li>`
    );
  });
  return depth ? items.join('') : `<ul class="nav-list">${items.join('')}</ul>`;
}

const relUrl = (page, out) => posix.relative(posix.dirname(page.out), out);

// Runs inline right after the sidebar so reopened branches never flicker.
const NAV_RESTORE = `<script>try{JSON.parse(sessionStorage.getItem('nav-open')||'[]').forEach(function(id){var li=document.querySelector('#sidebar li[data-nav-id="'+id+'"]');if(li){li.querySelector('.nav-toggle').setAttribute('aria-expanded','true');li.querySelector('ul').hidden=false}})}catch(e){}</script>`;

// Home › section › subsection › this page. Sections without an index.md have no
// page of their own, so they appear as plain text. The home page has no trail.
function breadcrumbHtml(page) {
  if (page.src === 'index.md') return '';
  const items = [
    `<li><a href="${esc(relUrl(page, 'index.html'))}">Introduction</a></li>`,
    ...page.trail.map((n) =>
      n.src ? `<li><a href="${esc(relUrl(page, toOut(n.src)))}">${esc(n.title)}</a></li>` : `<li>${esc(n.title)}</li>`,
    ),
    `<li aria-current="page">${esc(page.title)}</li>`,
  ];
  return `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${items.join('')}</ol></nav>\n`;
}

// The fine print on each page: the front matter fields listed in "pageMeta", on one
// line. It closes the page's "Status" section when there is one (see renderPage),
// and otherwise sits at the foot of the page.
// Section pages (index.md) never show it.
function metaHtml(page, tag = 'footer') {
  if (posix.basename(page.src) === 'index.md') return '';
  const items = Object.entries(config.pageMeta || {})
    .filter(([key]) => page.meta[key])
    .map(([key, label]) => {
      const value = page.meta[key];
      const shown = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `<time datetime="${value}">${value}</time>` : esc(value);
      const text = `${esc(label)} ${shown}`;
      // "modified" links to the source file's commit history ("sourceHistory" in the config).
      if (key !== 'modified' || !config.sourceHistory) return `<span>${text}</span>`;
      const url = `${config.sourceHistory.replace(/\/$/, '')}/${encodeURI(posix.join(config.contentDir, page.src))}`;
      return `<span><a href="${esc(url)}" title="Change history of this page on GitHub">${text}</a></span>`;
    });
  return items.length ? `<${tag} class="page-meta">${items.join('')}</${tag}>\n` : '';
}

// Renders a page's markdown, placing the fine print at the end of its "## Status"
// section. page.metaPlaced records whether that happened.
function renderPage(page, body) {
  const env = { page };
  const tokens = md.parse(body, env);
  const meta = metaHtml(page, 'p');
  const start = tokens.findIndex(
    (t, i) => t.type === 'heading_open' && t.tag === 'h2' && /^status$/i.test(tokens[i + 1].content.trim()),
  );
  page.metaPlaced = Boolean(meta) && start >= 0;
  if (page.metaPlaced) {
    let end = tokens.findIndex((t, i) => i > start && t.type === 'heading_open' && /^h[12]$/.test(t.tag));
    if (end < 0) end = tokens.length;
    const block = new tokens[0].constructor('html_block', '', 0);
    block.content = meta;
    tokens.splice(end, 0, block);
  }
  return md.renderer.render(tokens, md.options, env);
}

function pageHtml(page, tree, prev, next) {
  const root = posix.relative(posix.dirname(page.out), '') || '.';
  const r = `${root}/`;
  const pager = [
    prev ? `<a class="prev" href="${esc(relUrl(page, prev.out))}"><span>Previous</span>${esc(prev.title)}</a>` : '<span></span>',
    next ? `<a class="next" href="${esc(relUrl(page, next.out))}"><span>Next</span>${esc(next.title)}</a>` : '<span></span>',
  ].join('');
  const title = page.src === 'index.md' ? config.title : `${page.title} · ${config.title}`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="${r}assets/fonts.css">
<link rel="stylesheet" href="${r}assets/style.css">
<script>(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem('theme');if(localStorage.getItem('nav-collapsed')==='1')d.classList.add('nav-collapsed')}catch(e){}if(t!=='dark'&&t!=='light')t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.setAttribute('data-theme',t)})()</script>
</head>
<body data-root="${r}">
<header class="topbar">
  <button type="button" id="sidebar-toggle" class="icon-btn" aria-label="Toggle navigation" aria-controls="sidebar">
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
  </button>
  <a class="brand" href="${esc(config.logoLink)}">
    <img class="logo-light" src="${r}assets/${esc(config.logo)}" alt="Authentic Memory">
    <img class="logo-dark" src="${r}assets/${esc(config.logoDark)}" alt="Authentic Memory">
  </a>
  <div class="search" role="search">
    <input id="search-input" type="search" placeholder="Search…" autocomplete="off" spellcheck="false" aria-label="Search the manual">
    <div id="search-results" class="search-results" hidden></div>
  </div>
  <button type="button" id="theme-toggle" class="icon-btn" aria-label="Switch between light and dark mode" title="Light / dark mode">
    <svg class="icon-moon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
    <svg class="icon-sun" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="10" cy="10" r="3.4"/><path d="M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.7 4.7l1.3 1.3M14 14l1.3 1.3M4.7 15.3 6 14M14 6l1.3-1.3"/></g></svg>
  </button>
  <a class="icon-btn" href="${esc(config.githubLink)}" aria-label="Authentic Memory on GitHub" title="GitHub">
    <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>
  </a>
</header>
<div id="backdrop" class="backdrop"></div>
<nav id="sidebar" class="sidebar" aria-label="Table of contents">
<a class="nav-home" href="${r}index.html"${page.src === 'index.md' ? ' aria-current="page"' : ''}>Introduction</a>
${navHtml(tree, page)}
</nav>
${NAV_RESTORE}
<main class="content">
${breadcrumbHtml(page)}<article>
${page.html}
</article>
${page.metaPlaced ? '' : metaHtml(page)}<nav class="pager" aria-label="Previous and next page">${pager}</nav>
</main>
<script defer src="${r}assets/lunr.min.js"></script>
<script defer src="${r}assets/search-index.js"></script>
<script defer src="${r}assets/app.js"></script>
${page.hasMermaid ? `<script defer src="${r}assets/mermaid.min.js"></script>\n<script defer src="${r}assets/diagrams.js"></script>\n` : ''}</body>
</html>
`;
}

// -------------------------------------------------------------------- build

function write(rel, content) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

// The output folder holds nothing but generated files, so it is emptied on each build.
function cleanOutput() {
  if (!fs.existsSync(OUT)) return;
  for (const name of fs.readdirSync(OUT)) {
    if (!KEEP.has(name)) fs.rmSync(path.join(OUT, name), { recursive: true, force: true });
  }
}

function build() {
  if (!fs.existsSync(DOCS)) throw new Error(`Content folder not found: ${DOCS}`);
  assets.length = 0;
  const home = path.join(DOCS, 'index.md');
  if (!fs.existsSync(home)) fs.writeFileSync(home, `# ${config.title}\n`); // the site needs a home page
  const tree = scan(DOCS);

  // Flatten to reading order, remembering each page's section trail for search.
  const pages = [{ title: config.title, src: 'index.md', id: 'index.html', trail: [] }];
  (function walk(nodes, trail) {
    for (const n of nodes) {
      if (n.src) pages.push({ title: n.title, src: n.src, id: n.id, trail });
      walk(n.children, [...trail, n]);
    }
  })(tree, []);

  for (const page of pages) {
    page.out = toOut(page.src);
    const { meta, body } = readSource(path.join(DOCS, page.src));
    page.meta = meta;
    page.html = renderPage(page, body);
  }

  cleanOutput();
  pages.forEach((page, i) => write(page.out, pageHtml(page, tree, pages[i - 1], pages[i + 1])));

  const searchDocs = pages.map((p, i) => ({
    id: i,
    url: p.out,
    title: p.title,
    section: p.trail.map((n) => n.title).join(' › '),
    text: toText(p.html),
  }));
  write('assets/search-index.js', `window.SEARCH_DOCS = ${JSON.stringify(searchDocs)};\n`);

  const require = createRequire(import.meta.url);
  write('assets/lunr.min.js', fs.readFileSync(require.resolve('lunr/lunr.min.js')));
  write('assets/mermaid.min.js', fs.readFileSync(require.resolve('mermaid/dist/mermaid.min.js')));
  // The theme folder is copied whole, including the fonts/ folder.
  fs.cpSync(THEME, path.join(OUT, 'assets'), {
    recursive: true,
    filter: (src) => !path.basename(src).startsWith('.'),
  });
  for (const a of assets) write(toOut(a), fs.readFileSync(path.join(DOCS, a)));
  write('.nojekyll', ''); // GitHub Pages: serve the files as-is

  const rel = (p) => path.relative(ROOT, p);
  console.log(`Built ${pages.length} pages -> ${rel(OUT)}/index.html`);

  // Only a reminder here; the pre-commit hook is what blocks.
  for (const problem of checkFigures()) console.warn(`  warning: figure ${problem}`);
}

build();
