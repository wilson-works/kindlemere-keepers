'use strict';
// node --test kit/guard/
// James, 2026-12-05: a bare "allow:" line in the private list must never let a listed word through.
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

test('a list with a word and a bare "allow:" still refuses a saved file with that word', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'public-check-'));
  const repo = path.join(dir, 'repo');
  const list = path.join(dir, 'list.txt');
  fs.mkdirSync(path.join(repo, 'kit'), { recursive: true });
  fs.writeFileSync(list, 'Zebrafish\nallow:\n');
  const git = (...args) => execFileSync('git', args, { cwd: repo });
  git('init', '-q');
  git('config', 'kindlemere.wordlist', list);
  fs.writeFileSync(path.join(repo, 'kit', 'note.md'), 'Zebrafish was here\n');
  git('add', 'kit/note.md');
  const run = spawnSync(process.execPath, [path.join(__dirname, 'public-check.js'), '--commit'], { cwd: repo, encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  assert.strictEqual(run.status, 1);
  assert.match(run.stderr, /kit\/note\.md:1  private word: Zebrafish/);
});

// John, 2026-12-05: a file that is not UTF-8 text cannot be checked, so it is refused whatever its name.
test('a staged UTF-16 file holding the word is refused as unreadable', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'public-check-'));
  const repo = path.join(dir, 'repo');
  const list = path.join(dir, 'list.txt');
  fs.mkdirSync(path.join(repo, 'kit'), { recursive: true });
  fs.writeFileSync(list, 'Zebrafish\n');
  const git = (...args) => execFileSync('git', args, { cwd: repo });
  git('init', '-q');
  git('config', 'kindlemere.wordlist', list);
  fs.writeFileSync(path.join(repo, 'kit', 'u16.txt'), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('Zebrafish was here\n', 'utf16le')]));
  git('add', 'kit/u16.txt');
  const run = spawnSync(process.execPath, [path.join(__dirname, 'public-check.js'), '--commit'], { cwd: repo, encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  assert.strictEqual(run.status, 1);
  assert.match(run.stderr, /kit\/u16\.txt cannot be read as text, so it cannot be checked/);
});

// The check must pass its own file: its source holds the escape for U+FFFD, never the raw character.
test('a staged copy of public-check.js itself passes', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'public-check-'));
  const repo = path.join(dir, 'repo');
  const list = path.join(dir, 'list.txt');
  fs.mkdirSync(path.join(repo, 'kit', 'guard'), { recursive: true });
  fs.writeFileSync(list, 'Zebrafish\n');
  const git = (...args) => execFileSync('git', args, { cwd: repo });
  git('init', '-q');
  git('config', 'kindlemere.wordlist', list);
  fs.copyFileSync(path.join(__dirname, 'public-check.js'), path.join(repo, 'kit', 'guard', 'public-check.js'));
  git('add', 'kit/guard/public-check.js');
  const run = spawnSync(process.execPath, [path.join(__dirname, 'public-check.js'), '--commit'], { cwd: repo, encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  assert.strictEqual(run.status, 0, run.stderr);
});
