import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
const source = stripTypeScriptTypes(await readFile(new URL('../src/lib/chatTransport.ts', import.meta.url), 'utf8'));
const { demoReply, chatTransport } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
test('orienta al catálogo sin inventar precios', () => {
  const reply = demoReply('¿Qué precios tienen los equipos?');
  assert.equal(reply.actions[0].to, '/equipos');
  assert.match(reply.text, /no consulta precios/);
});
test('solicitar asesor no finge una transferencia', () => {
  const reply = demoReply('Hablar con un asesor');
  assert.equal(reply.actions[0].to, '/cotizacion');
  assert.match(reply.text, /no envía mensajes/);
});
test('no consulta datos privados de clientes', () => {
  const reply = demoReply('Quiero consultar mis líneas');
  assert.equal(reply.actions[0].to, '/clientes');
  assert.match(reply.text, /No compartas/);
});
test('rechaza mensajes vacíos y demasiado largos', async () => {
  for (const text of ['', ' ', 'x'.repeat(501)]) await assert.rejects(chatTransport.send(text, new AbortController().signal));
});
test('una conversación desmontada cancela la respuesta pendiente', async () => {
  const controller = new AbortController();
  const response = chatTransport.send('Hola', controller.signal);
  controller.abort();
  await assert.rejects(response, { name: 'AbortError' });
});
