// Behavior tests for scripts/check.mjs. Run: node --test scripts/check.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkHtml, checkFirebaseVersions } from './check.mjs';

const page = body => `<!doctype html>\n<html>\n<body>\n${body}\n</body>\n</html>\n`;

test('valid classic, module and importmap scripts pass', () => {
  const html = page([
    '<script src="https://example.com/lib.js"></script>',
    '<script>function a(){ return 1; }</script>',
    '<script type="importmap">{"imports":{"x":"https://example.com/x.js"}}</script>',
    '<script type="module">const y = 2; export {};</script>',
  ].join('\n'));
  assert.deepEqual(checkHtml('ok.html', html), []);
});

test('reports a classic-script syntax error at its HTML line', () => {
  const html = page('<script>\nconst ok = 1;\nconst broken = {;\n</script>');
  const [p, ...rest] = checkHtml('bad.html', html);
  assert.equal(rest.length, 0);
  assert.match(p.message, /syntax error/i);
  assert.equal(p.line, 6); // <script> opens on line 4 of the fixture
});

test('reports a module syntax error at its HTML line', () => {
  const html = page('<script type="module">\nimport x from "y";\nlet = ;\n</script>');
  const [p] = checkHtml('mod.html', html);
  assert.match(p.message, /SyntaxError/);
  assert.equal(p.line, 6);
});

test('reports invalid importmap JSON', () => {
  const html = page('<script type="importmap">{ imports: {} }</script>');
  const [p] = checkHtml('map.html', html);
  assert.match(p.message, /importmap is not valid JSON/);
});

test('reports a duplicate top-level function that would silently win', () => {
  const html = page('<script>\nfunction render(){}\nfunction other(){}\nasync function render(){}\n</script>');
  const [p] = checkHtml('dup.html', html);
  assert.match(p.message, /duplicate top-level function "render"/);
  assert.equal(p.line, 7);
});

test('nested (indented) functions with the same name are allowed', () => {
  const html = page('<script>\nfunction a(){\n  function helper(){}\n}\nfunction b(){\n  function helper(){}\n}\n</script>');
  assert.deepEqual(checkHtml('nested.html', html), []);
});

test('let redeclared across two classic blocks is caught', () => {
  const html = page('<script>let state = 1;</script>\n<script>let state = 2;</script>');
  const [p] = checkHtml('redecl.html', html);
  assert.match(p.message, /already been declared/);
});

test('flags pages that load different Firebase SDK versions', () => {
  const tag = v => `<script src="https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js"></script>`;
  assert.deepEqual(checkFirebaseVersions([
    { file: 'a.html', html: tag('10.14.1') },
    { file: 'b.html', html: tag('10.14.1') },
  ]), []);
  const [p] = checkFirebaseVersions([
    { file: 'a.html', html: tag('10.14.1') },
    { file: 'b.html', html: tag('11.0.0') },
  ]);
  assert.match(p.message, /10\.14\.1 \(a\.html\), 11\.0\.0 \(b\.html\)/);
});

test('two valid classic scripts on the same line are not a false positive', () => {
  const html = page('<script>let a = 1</script><script>let b = 2</script>');
  assert.deepEqual(checkHtml('sameline.html', html), []);
});

// --- Inline event handlers built from data (stored-XSS guard) ---
const handlerProblems = js => checkHtml('h.html', page(`<script>\n${js}\n</script>`))
  .filter(p => /inline .* handler/.test(p.message));

test('flags ${} interpolated into an inline handler (the profile-ID XSS shape)', () => {
  const [p, ...rest] = handlerProblems("const html = `<div onclick=\"selectProfile('${uid}')\">x</div>`;");
  assert.equal(rest.length, 0);
  assert.match(p.message, /inline onclick handler/);
  assert.equal(p.line, 5);
});

test('flags a string concatenated into an inline handler', () => {
  const [p] = handlerProblems(`const html = '<button onclick="editUser(\\'' + p.id + '\\')">Edit</button>';`);
  assert.match(p.message, /p\.id/);
});

test('flags a concatenated expression even when it starts with a number-like name', () => {
  assert.equal(handlerProblems(`const h = '<b onclick="go(' + i + 1 + ')">';`).length, 1);
  assert.equal(handlerProblems(`const h = '<b onclick="go(' + i + ')">';`).length, 1);
});

test('allows Number(...) and numeric literals concatenated into a handler', () => {
  assert.deepEqual(handlerProblems(`const h = '<b onclick="deleteLog(' + Number(i) + ')">x</b>' + '<b onclick="go(' + 3 + ')">';`), []);
});

test('allows static inline handlers, including quoted key checks', () => {
  assert.deepEqual(handlerProblems("const h = `<div onclick=\"openAddUser()\" onkeydown=\"if(event.key==='Enter'||event.key===' ')openAddUser()\">+</div>`;"), []);
});

test('ignores attributes that merely contain "on" (data-mark-done) and escaped data-* values', () => {
  assert.deepEqual(handlerProblems("const h = `<button data-mark-done=\"${a}:${b}\" data-profile-id=\"${escapeHtml(uid)}\">Done</button>`;"), []);
});

test('escapeHtml() inside a handler is still flagged: entities are decoded before the JS runs', () => {
  const [p] = handlerProblems("const h = `<b onclick=\"go('${escapeHtml(id)}')\">x</b>`;");
  assert.match(p.message, /escapeHtml\(\) does not make handler JS safe/);
});

test('an expression containing the attribute quote is still flagged (fails closed)', () => {
  assert.equal(handlerProblems(`const h = '<b onclick="go(' + (a ? "x" : "y") + ')">';`).length, 1);
});
