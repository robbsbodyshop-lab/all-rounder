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
