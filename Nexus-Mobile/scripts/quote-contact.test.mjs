import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
const source = stripTypeScriptTypes(await readFile(new URL('../src/lib/quoteContact.ts', import.meta.url), 'utf8'));
const { parseQuoteContact, defaultQuoteContact } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
test('valida exclusivamente los tres datos de contacto', () => {
 assert.deepEqual(parseQuoteContact(defaultQuoteContact), defaultQuoteContact);
 for (const patch of [{email:'correo'}, {phone:'abc'}, {address:' '}, {phone:'12'}]) assert.throws(() => parseQuoteContact({...defaultQuoteContact,...patch}));
 assert.deepEqual(parseQuoteContact({...defaultQuoteContact,title:'No permitido'}),defaultQuoteContact);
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
    const sql = await readFile(new URL('../supabase/11-contacto-cotizacion.sql', import.meta.url), 'utf8');
    await db.exec(sql); await db.exec(sql);
    await db.exec('set role anon');
    assert.equal((await db.query('select content from contacto_cotizacion')).rows.length, 1);
    await assert.rejects(db.query('update contacto_cotizacion set revision=2'), /permission denied/);
    await db.exec('reset role; set role authenticated');
    assert.equal((await db.query('update contacto_cotizacion set revision=2 returning id')).rows.length, 0);
    await db.exec(`select set_config('test.uid','11111111-1111-4111-8111-111111111111',false)`);
    assert.equal((await db.query('update contacto_cotizacion set revision=2 where revision=1 returning id')).rows.length, 1);
    assert.equal((await db.query('update contacto_cotizacion set revision=3 where revision=1 returning id')).rows.length, 0);
  } finally { await db.close(); }
});
