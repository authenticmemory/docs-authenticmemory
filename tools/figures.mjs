#!/usr/bin/env node
// Reminds you to review a figure when the text it illustrates changes.
//
//   node tools/figures.mjs                 check the working tree
//   node tools/figures.mjs --staged        check what is about to be committed (pre-commit hook)
//   node tools/figures.mjs ok fig-07b ...  confirm figures as reviewed ("ok --all" for every one)
//
// figures.lock.json holds a fingerprint of each SVG and of the page sections it
// illustrates, taken when somebody last confirmed the two agree. A figure belongs to
// the section it appears in; "figures" in manual.config.json lists the pages to check
// and any further sections a figure depends on. It cannot tell whether a figure is right.

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG = 'manual.config.json';
const LOCK = 'tools/figures.lock.json';
const posix = path.posix;

const git = (...args) =>
  execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });

// Two views of the repository: files on disk, or files in the git index.
const disk = {
  read: (f) => (fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : null),
  list: (dir) =>
    fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)).map((n) => posix.join(dir, n)) : [],
};
const staged = {
  read: (f) => (git('ls-files', '--', f).trim() ? git('show', `:${f}`) : null),
  list: (dir) => git('ls-files', '-z', '--', `${dir}/`).split('\0').filter(Boolean),
};

const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);

// Splits a page at its #, ## and ### headings, ignoring those inside code blocks.
// A numbered heading is known by its number ("6.2"), any other by its text.
function sections(text) {
  const found = new Map();
  let current = null;
  let fence = null;
  for (const line of text.split(/\r?\n/)) {
    const mark = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (mark && !fence) fence = mark[1];
    else if (mark && mark[1].startsWith(fence) && !mark[2].trim()) fence = null;
    const heading = !fence && !mark && line.match(/^#{1,3}\s+(.+?)\s*#*$/);
    if (heading) {
      const number = heading[1].match(/^(\d+(?:\.\d+)*)\.?\s/);
      current = number ? number[1] : heading[1];
      if (!found.has(current)) found.set(current, '');
    }
    if (current !== null) found.set(current, `${found.get(current)}${line}\n`);
  }
  return found;
}

// Line wrapping and link addresses do not affect a figure, so they are left out.
const normalize = (text) => text.replace(/(?<!!\[[^\]]*)\]\([^)]*\)/g, ']').replace(/\s+/g, ' ').trim();

// Returns every figure with its current fingerprints, plus problems with the setup.
function collect(view) {
  const config = JSON.parse(view.read(CONFIG) ?? '{}');
  const figures = new Map();
  const errors = [];
  const { pages = [], sections: extra = {} } = config.figures ?? {};
  for (const page of pages) {
    const src = posix.join(config.contentDir, page);
    const text = view.read(src);
    if (text === null) {
      errors.push(`${src}: page listed under "figures" in ${CONFIG} not found`);
      continue;
    }
    const parts = sections(text);
    const used = new Map(); // svg path -> sections it appears in
    for (const [id, body] of parts) {
      for (const [, href] of body.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+\.svg)/g)) {
        if (/^[a-z][a-z0-9+.-]*:/i.test(href)) continue;
        const file = posix.join(posix.dirname(src), decodeURI(href));
        used.set(file, [...(used.get(file) ?? []), id]);
      }
    }
    for (const [file, ids] of used) {
      const svg = view.read(file);
      if (svg === null) {
        errors.push(`${file}: shown in ${src} but missing`);
        continue;
      }
      const deps = {};
      for (const id of new Set([...ids, ...(extra[posix.basename(file, '.svg')] ?? [])])) {
        if (parts.has(id)) deps[id] = hash(normalize(parts.get(id)));
        else errors.push(`${file}: section "${id}" in ${CONFIG} not found in ${src}`);
      }
      figures.set(file, { svg: hash(svg), sections: deps });
    }
    for (const file of view.list(posix.join(posix.dirname(src), 'assets'))) {
      if (file.endsWith('.svg') && !used.has(file)) errors.push(`${file}: not used in ${src}; delete it or show it`);
    }
  }
  return { figures, errors };
}

const readLock = (view) => JSON.parse(view.read(LOCK) ?? '{}');

// Returns one message per problem; an empty list means everything is confirmed.
export function checkFigures(view = disk) {
  const { figures, errors } = collect(view);
  const lock = readLock(view);
  const problems = [...errors];
  for (const [file, now] of figures) {
    const name = posix.basename(file, '.svg');
    const then = lock[file];
    if (!then) {
      problems.push(`${name}: new figure, not confirmed yet`);
      continue;
    }
    const ids = new Set([...Object.keys(now.sections), ...Object.keys(then.sections)]);
    const changed = [...ids].filter((id) => now.sections[id] !== then.sections[id]);
    if (changed.length) problems.push(`${name}: text changed in section ${changed.join(', ')}; review the figure`);
    else if (now.svg !== then.svg) problems.push(`${name}: figure changed; check it against the text`);
  }
  return problems;
}

function confirm(names) {
  const { figures } = collect(disk);
  const old = readLock(disk);
  const all = names.includes('--all');
  const chosen = new Set();
  for (const name of names.filter((n) => n !== '--all')) {
    const hits = [...figures.keys()].filter((f) => {
      const base = posix.basename(f, '.svg');
      return base === name.replace(/\.svg$/, '') || base.startsWith(`${name}-`);
    });
    if (hits.length !== 1) throw new Error(`"${name}" matches ${hits.length} figures; give one figure's name`);
    chosen.add(hits[0]);
  }
  if (!all && !chosen.size) throw new Error('name the figures to confirm, e.g. npm run figures:ok fig-07b');
  const lock = {};
  for (const file of [...figures.keys()].sort()) {
    const entry = all || chosen.has(file) ? figures.get(file) : old[file];
    if (entry) lock[file] = entry;
  }
  fs.writeFileSync(path.join(ROOT, LOCK), `${JSON.stringify(lock, null, 2)}\n`);
  console.log(`Confirmed ${all ? figures.size : chosen.size} figure(s). Commit ${LOCK} with your change.`);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...rest] = process.argv.slice(2);
  try {
    if (command === 'ok') confirm(rest);
    else {
      const problems = checkFigures(command === '--staged' ? staged : disk);
      if (problems.length) {
        console.error(`Figures to review:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
        console.error(`\nUpdate each figure if needed, then run "npm run figures:ok <name>" and stage ${LOCK}.`);
        process.exitCode = 1;
      } else console.log('Figures: all confirmed.');
    }
  } catch (e) {
    console.error(`figures: ${e.message}`);
    process.exitCode = 1;
  }
}
