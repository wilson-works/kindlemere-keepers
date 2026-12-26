#!/usr/bin/env node
'use strict';
// The public content check. This repo is public, so nothing personal may land in it.
// Before every commit and every push it refuses:
//   1. any added line or path carrying a word from the private word list (the list lives outside this repo,
//      because the words themselves are personal; its path is kept in local git config, never committed),
//   2. .ics files and pictures (screenshots; the art here is SVG),
//   3. a new top-level path this repo has never used.
// No list on this computer, or one that cannot be read, means nothing can be checked, so it refuses rather than passing.
//
//   node kit/guard/public-check.js --install <word list>   set the list's path and install the git hooks
//   node kit/guard/public-check.js --all                   report every hit in the whole tree; changes nothing
//   --commit / --push <remote>                             what the hooks run
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Every top-level path in this repo's history (git log --all --name-only, read 2026-12-04).
const KNOWN_TOP = new Set(['.claude', '.gitattributes', '.gitignore', 'README.md', 'agent.json', 'agents',
  'art.svg', 'bundle.json', 'door.svg', 'exports', 'kit', 'mark.svg']);
const ICS = /\.ics$/i;
const PICTURE = /\.(png|jpe?g|gif|webp|heic|heif|bmp|tiff?)$/i;
const SHOT = /screen[\s_-]?(shot|capture)/i;
const MARK = '# kindlemere public check';
const ZERO = /^0+$/;

const git = (args, input) => execFileSync('git', args, { encoding: 'utf8', input, maxBuffer: 1 << 28 });

function stop(lines) {
  console.error(['REFUSED by the public content check (kit/guard/public-check.js).', ...lines].join('\n'));
  process.exit(1);
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let ALLOW = []; // phrases already public, set by loadWords

function loadWords() {
  let file = '';
  try { file = git(['config', '--get', 'kindlemere.wordlist']).trim(); } catch { /* not set */ }
  if (!file) {
    stop(['No private word list is set on this computer, so nothing could be checked.',
      'Set it once: node kit/guard/public-check.js --install <path to the word list>']);
  }
  if (!fs.existsSync(file)) {
    stop([`The private word list is missing on this computer: ${file}`,
      'Nothing could be checked. Put the list back at that path (never inside this repo) and try again.']);
  }
  // A list saved as UTF-16 (PowerShell's > does it) would read as words that never match, and let everything through.
  const raw = fs.statSync(file).isFile() ? fs.readFileSync(file) : null;
  if (!raw || raw.includes(0) || !require('buffer').isUtf8(raw)) {
    stop([`The private word list cannot be read as text: ${file}`, 'Nothing could be checked. Save it as a UTF-8 text file and try again.']);
  }
  // A line "allow: <phrase>" is a phrase already public (a cited author, say), never a word to refuse.
  const lines = raw.toString('utf8').split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
  ALLOW = lines.filter((s) => /^allow:/i.test(s)).map((s) => s.slice(6).trim()).filter(Boolean) // a bare "allow:" is dropped
    .map((p) => new RegExp(escape(p), 'gi'));
  const words = lines.filter((s) => !/^allow:/i.test(s));
  if (!words.length) stop([`The private word list is empty: ${file}`]);
  return words.map((w) => ({
    w,
    re: new RegExp(`\\b${w.split(/\s+/).map(escape).join('[\\s-]*')}(s|es|'s)?\\b`, 'i'),
  }));
}

// camelCase and snake_case are split first, so a word hidden inside a name in code is still seen.
function scanLine(text, label, out, words) {
  const plain = ALLOW.reduce((t, re) => t.replace(re, ' '), text).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
  for (const { w, re } of words) if (re.test(plain)) out.push(`${label}  private word: ${w}`);
}

function checkPath(p, words, out, where) {
  const top = p.split('/')[0];
  if (!KNOWN_TOP.has(top)) out.push(`${where}${p}  new top-level path "${top}" (this repo has never used it)`);
  if (ICS.test(p)) out.push(`${where}${p}  .ics file`);
  else if (PICTURE.test(p) || SHOT.test(p)) out.push(`${where}${p}  picture or screenshot (the art here is SVG)`);
  scanLine(p, `${where}${p} (path)`, out, words);
}

// Reads a -U0 patch and checks only the lines it adds. Inside a hunk its @@ counts say how many lines follow,
// so an added line that starts "++ " is read as content, never as a file header.
function checkPatch(patch, words, out, where) {
  let file = null;
  let n = 0;
  let add = 0;
  let del = 0;
  const seen = new Set(); // A file git calls binary, or a line not valid UTF-8 (read back as U+FFFD), cannot be checked.
  const unreadable = (f) => seen.has(f) || (seen.add(f), out.push(`${where}${f} cannot be read as text, so it cannot be checked`));
  for (const line of patch.split('\n')) {
    if (add && line.startsWith('+') && line.includes('\uFFFD')) unreadable(file);
    if (add || del) {
      if (line.startsWith('+')) { scanLine(line.slice(1), `${where}${file}:${n}`, out, words); n += 1; add -= 1; }
      else if (line.startsWith('-')) del -= 1;
      continue;
    }
    if (line.startsWith('+++ ')) { file = line.slice(4).replace(/^"?b\//, '').replace(/"$/, ''); continue; }
    const bin = /^Binary files .* and "?b\/(.*?)"? differ$/.exec(line);
    if (bin) { unreadable(bin[1]); continue; }
    const h = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (h) [del, n, add] = [h[1] === undefined ? 1 : +h[1], +h[2], h[3] === undefined ? 1 : +h[3]];
  }
}

function checkChange(namesZ, patch, words, out, where = '') {
  for (const p of namesZ.split('\0').filter(Boolean)) checkPath(p, words, out, where);
  checkPatch(patch, words, out, where);
}

function report(out, what) {
  if (!out.length) return;
  stop([`${out.length} problem(s) in ${what}:`, ...out.map((s) => `  ${s}`),
    'Take these out of the change. The list of words is private and lives outside this repo.']);
}

function onCommit() {
  const words = loadWords();
  const out = [];
  const flags = ['--cached', '--no-color', '--no-ext-diff', '--no-textconv', '--diff-filter=ACMR'];
  checkChange(git(['diff', ...flags, '--name-only', '-z']), git(['diff', ...flags, '-U0']), words, out);
  report(out, 'this commit');
}

// A remote tip this computer does not have is left out of the range, never a crash.
function hasCommit(sha) {
  try { git(['cat-file', '-e', `${sha}^{commit}`]); return true; } catch { return false; }
}

function onPush(remote, stdin) {
  const words = loadWords();
  const out = [];
  for (const line of stdin.split('\n').filter(Boolean)) {
    const [, lsha, , rsha] = line.split(' ');
    if (!lsha || ZERO.test(lsha)) continue; // a delete adds nothing
    const not = ['--not', `--remotes=${remote}`];
    if (rsha && !ZERO.test(rsha) && hasCommit(rsha)) not.push(rsha);
    for (const c of git(['rev-list', lsha, ...not]).split('\n').filter(Boolean)) {
      const flags = ['-r', '-m', '--root', '--no-commit-id', '--no-color', '--diff-filter=ACMR', c];
      const where = `${c.slice(0, 8)} `;
      checkChange(git(['diff-tree', '--name-only', '-z', ...flags]), git(['diff-tree', '-p', '-U0', ...flags]), words, out, where);
      scanLine(git(['log', '-1', '--format=%B', c]), `${where}commit message`, out, words);
    }
  }
  report(out, `this push to ${remote}`);
}

function onAll() {
  const words = loadWords();
  const out = [];
  for (const p of git(['ls-files', '-z']).split('\0').filter(Boolean)) {
    checkPath(p, words, out, '');
    const buf = fs.readFileSync(p);
    if (buf.includes(0) || !require('buffer').isUtf8(buf)) { out.push(`${p} cannot be read as text, so it cannot be checked`); continue; }
    buf.toString('utf8').split('\n').forEach((text, i) => scanLine(text, `${p}:${i + 1}`, out, words));
  }
  console.log(out.length ? out.join('\n') : 'No hits.');
  console.log(`${out.length} hit(s) in the tree. Nothing was changed.`);
}

// Each hook keeps the hook that was there before (renamed to <hook>.chained) and runs it first. It runs the copy
// of this check kept in the hooks folder, so a checkout cut before kit/guard existed is checked too.
const COPY = 'kindlemere-public-check.js';
function hookText(name, args, readsStdin) {
  return ['#!/bin/sh', `${MARK}: installed by kit/guard/public-check.js --install. The hook that was here before`,
    `# is ${name}.chained; it runs first and is never replaced.`,
    'here=$(dirname "$0")',
    readsStdin ? 'input=$(cat)' : 'input=',
    `feed() { if [ -n "$input" ]; then printf '%s\\n' "$input"; fi; }`,
    `if [ -f "$here/${name}.chained" ]; then feed | sh "$here/${name}.chained" "$@" || exit 1; fi`,
    `feed | node "$here/${COPY}" ${args}`, ''].join('\n');
}

function install(list) {
  if (!list || !fs.existsSync(list)) stop([`Word list not found: ${list || '(none given)'}`, 'Usage: --install <path to the word list>']);
  const abs = path.resolve(list);
  const rel = path.relative(git(['rev-parse', '--show-toplevel']).trim(), abs);
  if (!rel.startsWith('..') && !path.isAbsolute(rel)) { // another drive gives an absolute rel: outside
    stop(['The word list must live outside this repo: the words themselves are personal.']);
  }
  git(['config', 'kindlemere.wordlist', abs]);
  const hooks = path.resolve(git(['rev-parse', '--git-path', 'hooks']).trim());
  fs.mkdirSync(hooks, { recursive: true });
  fs.copyFileSync(__filename, path.join(hooks, COPY));
  for (const [name, args, readsStdin] of [['pre-commit', '--commit', false], ['pre-push', '--push "$1"', true]]) {
    const hook = path.join(hooks, name);
    if (fs.existsSync(hook) && !fs.readFileSync(hook, 'utf8').includes(MARK)) fs.renameSync(hook, `${hook}.chained`);
    fs.writeFileSync(hook, hookText(name, args, readsStdin), { mode: 0o755 });
    console.log(`installed ${hook}${fs.existsSync(`${hook}.chained`) ? ` (runs ${name}.chained first)` : ''}`);
  }
  console.log(`word list: ${abs}`);
}

if (require.main === module) {
  const [mode, arg] = process.argv.slice(2);
  if (mode === '--commit') onCommit();
  else if (mode === '--push') onPush(arg || 'origin', fs.readFileSync(0, 'utf8'));
  else if (mode === '--all') onAll();
  else if (mode === '--install') install(arg);
  else stop(['Usage: --install <word list> | --all | --commit | --push <remote>']);
}
