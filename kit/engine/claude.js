'use strict';

/**
 * kit/engine/claude.js — where Claude Code is on this computer, for the rooms that talk (Avo's and Tumble's).
 * Node built-ins only.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const isFile = (f) => { try { return fs.statSync(f).isFile(); } catch (_) { return false; } };

// Claude Code on this computer: the newest the VS Code extension carries (an npm install on the PATH can lag far
// behind it), else claude on the PATH, else ~/.local/bin, else where npm puts it on Windows. Null when there is none.
function findClaude() {
  const exe = process.platform === 'win32' ? 'claude.exe' : 'claude';
  const base = path.join(os.homedir(), '.vscode', 'extensions');
  let dirs = [];
  try { dirs = fs.readdirSync(base).filter((d) => /^anthropic\.claude-code-\d/.test(d)); } catch (_) { dirs = []; }
  const ver = (d) => (/-(\d+(?:\.\d+)*)/.exec(d) || [0, '0'])[1].split('.').map(Number);
  dirs.sort((a, b) => { const x = ver(a); const y = ver(b); for (let i = 0; i < Math.max(x.length, y.length); i += 1) if ((x[i] || 0) !== (y[i] || 0)) return (y[i] || 0) - (x[i] || 0); return 0; });
  for (const d of dirs) { const f = path.join(base, d, 'resources', 'native-binary', exe); if (isFile(f)) return f; }
  const paths = String(process.env.PATH || process.env.Path || '').split(path.delimiter).filter(Boolean);
  paths.push(path.join(os.homedir(), '.local', 'bin'));
  if (process.env.APPDATA) paths.push(path.join(process.env.APPDATA, 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin'));
  for (const p of paths) { const f = path.join(p.replace(/^"|"$/g, ''), exe); if (isFile(f)) return f; }
  return null;
}

module.exports = { findClaude };
