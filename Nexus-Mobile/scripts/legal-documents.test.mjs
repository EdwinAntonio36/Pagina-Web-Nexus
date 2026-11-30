import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes, createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const source = stripTypeScriptTypes(await readFile(new URL('../src/lib/legalDocuments.ts', import.meta.url), 'utf8'))
  .replace('import defaults from "../data/legalDefaults.json";', 'const defaults = {};');
const legal = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const component = ts.transpileModule(await readFile(new URL('../src/components/LegalText.tsx', import.meta.url), 'utf8'), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
}).outputText;
const exports = {};
new Function('require','exports',component)((name) => name === '../lib/legalDocuments' ? legal : require(name), exports);

test('rechaza documentos vacíos y textos fuera del límite', () => {
  for (const [title, content] of [['', 'texto'], ['Título', '   '], ['x'.repeat(161),'texto'], ['Título','x'.repeat(100001)]]) {
    assert.throws(() => legal.validateLegalText(title,content));
  }
  assert.deepEqual(legal.validateLegalText(' Título ', ' Texto '), {title:'Título',content:'Texto'});
});
test('interpreta títulos, listas y párrafos sin HTML', () => {
  const blocks = legal.legalBlocks('## Título\n\n- Uno\n- Dos\n\nPárrafo');
  assert.deepEqual(blocks.map(b => b.kind), ['heading','list','paragraph']);
  assert.deepEqual(blocks[1].lines, ['Uno','Dos']);
});
test('no ejecuta scripts, imágenes HTML ni enlaces javascript del editor', () => {
  const html = renderToStaticMarkup(React.createElement(exports.default, {content:'<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n<a href="javascript:alert(1)">abrir</a>'}));
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<img '));
  assert.ok(!html.includes('<a '));
  assert.ok(html.includes('&lt;script&gt;'));
});
test('los documentos existentes se conservan para la carga inicial', async () => {
  const defaults = JSON.parse(await readFile(new URL('../src/data/legalDefaults.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(defaults).sort(), ['cookies','privacy','terms']);
  for (const d of Object.values(defaults)) assert.doesNotThrow(() => legal.validateLegalText(d.title,d.content));
  assert.match(defaults.privacy.content, /NEXUS MOBILE SOLUTIONS SAS/);
});
