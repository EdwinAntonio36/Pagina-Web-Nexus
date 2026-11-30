import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
const source = stripTypeScriptTypes(await readFile(new URL('../src/lib/faqContent.ts', import.meta.url), 'utf8'));
const { parseFaqItems, defaultFaqItems } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
test('valida preguntas, lista vacía, límites e identificadores únicos', () => {
 assert.deepEqual(parseFaqItems(defaultFaqItems), defaultFaqItems);
 assert.deepEqual(parseFaqItems([]), []);
 for (const value of [null, {}, [defaultFaqItems[0], defaultFaqItems[0]], [{ ...defaultFaqItems[0], answer: ' ' }], [{ ...defaultFaqItems[0], question: 'a'.repeat(301) }]]) assert.throws(() => parseFaqItems(value));
 assert.equal(parseFaqItems([{...defaultFaqItems[0], answer: 'Uno\nDos'}])[0].answer, 'Uno\nDos');
});
test('contenido público, edición solo admin y conflicto de revisión', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
      grant usage on schema auth to anon,authenticated;
      create table public.administradores(user_id uuid primary key);
      grant select on public.administradores to authenticated;
      insert into public.administradores values('11111111-1111-4111-8111-111111111111');`);
    const sql = await readFile(new URL('../supabase/10-contenido-faqs.sql', import.meta.url), 'utf8');
    await db.exec(sql); await db.exec(sql);
    await db.exec('set role anon');
    assert.equal((await db.query('select content from contenido_faqs')).rows.length, 1);
    await assert.rejects(db.query('update contenido_faqs set revision=2'), /permission denied/);
    await db.exec('reset role; set role authenticated');
    assert.equal((await db.query('update contenido_faqs set revision=2 returning id')).rows.length, 0);
    await db.exec(`select set_config('test.uid','11111111-1111-4111-8111-111111111111',false)`);
    assert.equal((await db.query('update contenido_faqs set revision=2 where revision=1 returning id')).rows.length, 1);
    assert.equal((await db.query('update contenido_faqs set revision=3 where revision=1 returning id')).rows.length, 0);
  } finally { await db.close(); }
});
