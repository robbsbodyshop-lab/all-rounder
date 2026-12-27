#!/usr/bin/env node
// Deterministic checks for the single-file HTML apps in this repo.
// Zero dependencies: needs only Node (>= 20). See docs/adr/0003-zero-dependency-checks.md.
//
//   node scripts/check.mjs           check every *.html in the repo root
//   node scripts/check.mjs --hook    Claude Code PostToolUse mode: reads the hook
//                                    JSON on stdin, skips unless an .html/.js/.mjs
//                                    file was touched, exits 2 so Claude sees errors
//
// Public interface: checkHtml(fileName, html) -> Problem[]  ({ file, line, message })

import { readFileSync, readdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
const CLASSIC_TYPES = new Set(['text/javascript', 'application/javascript']);
const TOP_LEVEL_FN_RE =/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/;

const lineAt = (text, index) => text.slice(0, index).split('\n').length;
const attr = (attrs, name) => {
  const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? (m[1] ?? m[2] ?? m[3]) : null;
};

/** Split a page into its inline <script> blocks, with the HTML line each body starts on. */
function inlineScripts(html) {
  const blocks = [];
  for (const m of html.matchAll(SCRIPT_RE)) {
    const [, attrs, body] = m;
    if (attr(attrs, 'src') !== null) continue;
    const bodyStart = m.index + m[0].indexOf('>') + 1;
    const type = (attr(attrs, 'type') || 'text/javascript').toLowerCase();
    blocks.push({ type, body, line: lineAt(html, bodyStart) });
  }
  return blocks;
}

/** Pad code with blank lines so parser line numbers equal HTML line numbers. */
const padTo = (line, code) => '\n'.repeat(line - 1) + code;

function syntaxLine(err) {
  const m = String(err.stack || '').match(/:(\d+)\r?\n/);
  return m ? Number(m[1]) : null;
}

function checkClassicScripts(file, blocks, problems) {
  if (blocks.length === 0) return;
  // Classic scripts share one global scope, so parse them as one program, each
  // block at its real HTML line. This also catches `let`/`const` redeclared
  // across blocks, which throws at page load.
  let source = '';
  for (const b of blocks) {
    const used = source.split('\n').length;
    // Always at least one newline between blocks, so tokens from two blocks on the
    // same HTML line never fuse (`let a=1let b=2`). Lines can then be off by one.
    const gap = source === '' ? b.line - 1 : Math.max(1, b.line - used);
    source += '\n'.repeat(gap) + b.body;
  }
  try {
    new vm.Script(source, { filename: file });
  } catch (err) {
    problems.push({ file, line: syntaxLine(err), message: `JS syntax error: ${err.message}` });
  }

  // Sloppy-mode JS allows a second top-level `function foo` to silently replace
  // the first. In 2,500-line files that is an easy agent mistake, so ban it.
  const seen = new Map();
  for (const b of blocks) {
    b.body.split('\n').forEach((text, i) => {
      const m = text.match(TOP_LEVEL_FN_RE);
      if (!m) return;
      const line = b.line + i;
      if (seen.has(m[1])) {
        problems.push({ file, line, message: `duplicate top-level function "${m[1]}" (first declared on line ${seen.get(m[1])}); the later one silently wins` });
      } else {
        seen.set(m[1], line);
      }
    });
  }
}

function checkModuleScript(file, block, problems) {
  const dir = mkdtempSync(join(tmpdir(), 'html-check-'));
  try {
    const tmp = join(dir, 'module.mjs');
    writeFileSync(tmp, padTo(block.line, block.body));
    const res = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
    if (res.status !== 0) {
      const out = res.stderr || res.stdout || '';
      const line = Number((out.match(/module\.mjs:(\d+)/) || [])[1]) || block.line;
      const msg = (out.match(/^(SyntaxError: .*)$/m) || [, 'module failed to parse'])[1];
      problems.push({ file, line, message: `JS module ${msg}` });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function checkJsonBlock(file, block, problems) {
  try {
    JSON.parse(block.body);
  } catch (err) {
    problems.push({ file, line: block.line, message: `${block.type} is not valid JSON: ${err.message}` });
  }
}

/** Run every check on one HTML document. Returns a list of problems (empty = pass). */
export function checkHtml(file, html) {
  const problems = [];
  const blocks = inlineScripts(html);
  checkClassicScripts(file, blocks.filter(b => CLASSIC_TYPES.has(b.type)), problems);
  for (const b of blocks) {
    if (b.type === 'module') checkModuleScript(file, b, problems);
    else if (b.type === 'importmap' || b.type.endsWith('json')) checkJsonBlock(file, b, problems);
  }
  return problems;
}

/** Every page in a repo must load the same Firebase SDK version (see docs/adr/0002). */
export function checkFirebaseVersions(pages) {
  const versions = new Map();
  for (const { file, html } of pages) {
    for (const m of html.matchAll(/firebasejs\/(\d+\.\d+\.\d+)\//g)) {
      if (!versions.has(m[1])) versions.set(m[1], file);
    }
  }
  if (versions.size <= 1) return [];
  const list = [...versions].map(([v, f]) => `${v} (${f})`).join(', ');
  return [{ file: '*', line: null, message: `Firebase SDK versions differ across pages: ${list}` }];
}

function readHookTarget() {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
    return input?.tool_input?.file_path || '';
  } catch {
    return '';
  }
}

function main() {
  const hook = process.argv.includes('--hook');
  if (hook && !/\.(html?|m?js)$/i.test(readHookTarget())) process.exit(0);

  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const pages = readdirSync(root)
    .filter(f => f.toLowerCase().endsWith('.html'))
    .sort()
    .map(file => ({ file, html: readFileSync(join(root, file), 'utf8') }));

  const problems = [
    ...pages.flatMap(p => checkHtml(p.file, p.html)),
    ...checkFirebaseVersions(pages),
  ];

  if (problems.length === 0) {
    if (!hook) console.log(`check: ${pages.length} page(s) OK (${pages.map(p => p.file).join(', ')})`);
    return;
  }
  for (const p of problems) console.error(`${p.file}${p.line ? ':' + p.line : ''}  ${p.message}`);
  console.error(`check: ${problems.length} problem(s). Fix them before reporting the work as done.`);
  process.exit(hook ? 2 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
