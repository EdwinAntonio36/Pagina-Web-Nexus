import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
const source = stripTypeScriptTypes(await readFile(new URL('../src/lib/priceImport.ts', import.meta.url), 'utf8'));
const { automaticPriceSelection, parseAmount, parsePriceRows, priceTargets, suggestTarget, buildPriceChanges, priceSnapshot } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const headers = ['MARCA', 'MODELO', 'TECNOLOGÍA', 'CLAVE SAP', 'PRECIO PÚBLICO PROMOCIÓN CON IVA'];
const product = { id: 'equipo', name: 'Samsung Equipo', brand: 'Samsung', model: 'Equipo', price: '$100.00', oldPrice: '$150.00', monthlyPayment: '12 pagos', active: true, capacities: [{ label: '128 GB' }, { label: '256 GB', oldPrice: '', monthlyPayment: '' }] };
test('precios válidos y rechazo de ceros, fórmulas, decimales y formato ambiguo', () => {
  assert.equal(parseAmount('$1,299.90'), 1299.9);
  for (const invalid of [0, -4, 'gratis', '=1+2', '1.299,90', '1,29', null, 12.345, 1000001]) assert.equal(parseAmount(invalid), null);
});
test('encabezados, filas vacías, duplicados y falta de precio', () => {
  const rows = parsePriceRows([['Título'], headers, ['Samsung', 'Equipo', 'LTE', '123', 200], [], ['Samsung', 'Equipo', 'LTE', '456', 300], ['Marca', 'Otro', '', '', null]]);
  assert.equal(rows[0].row, 3);
  assert.match(rows[0].issue, /repetido/);
  assert.match(rows[2].issue, /inválido/);
  assert.throws(() => parsePriceRows([['MARCA', 'MODELO']]));
});
test('coincidencias conservadoras y rechazo de dos filas para una capacidad', () => {
  const targets = priceTargets([product]);
  const [row] = parsePriceRows([headers, ['Samsung', 'Samsung Equipo 128GB', 'LTE', '123', 200]]);
  assert.equal(suggestTarget(row, targets, []), targets[0].id);
  assert.equal(suggestTarget({ ...row, model: 'Samsung Equipo' }, targets, []), '');
  assert.equal(suggestTarget(row, targets, [{ source_key: row.key, product_id: 'eliminado', capacity: '' }]), '');
  assert.throws(() => buildPriceChanges([row, { ...row, row: 3 }], { 2: targets[0].id, 3: targets[0].id }, new Set([2, 3]), targets), /dos filas/);
});
test('RPC: permisos, cambios atómicos, concurrencia, variantes e idempotencia', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
      create table public.administradores(user_id uuid primary key);
      insert into public.administradores values ('11111111-1111-4111-8111-111111111111');
      select set_config('test.uid','11111111-1111-4111-8111-111111111111',false);`);
    await db.exec(await readFile(new URL('../supabase/01-catalogo-esquema.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/08-importar-precios.sql', import.meta.url), 'utf8'));
    await db.query(`insert into productos(id,name,price,"oldPrice","monthlyPayment",image,capacities) values($1,$2,$3,$4,$5,'/a.png',$6)`, [product.id, product.name, product.price, product.oldPrice, product.monthlyPayment, JSON.stringify(product.capacities)]);
    const change = { source_key: 'SAMSUNG|EQUIPO|LTE', source_model: 'Equipo', product_id: product.id, capacity: '128 GB', amount: 200, expected: priceSnapshot(product) };
    const call = (changes, id = '22222222-2222-4222-8222-222222222222') => db.query('select importar_precios_catalogo($1,$2,$3,$4) as result', [id, 'precios.xlsx', 'a'.repeat(64), JSON.stringify(changes)]);
    await db.exec(`select set_config('test.uid','33333333-3333-4333-8333-333333333333',false)`);
    await assert.rejects(call([change]), /administrador/);
    await db.exec(`select set_config('test.uid','11111111-1111-4111-8111-111111111111',false)`);
    await assert.rejects(call([change, { ...change, source_key: 'OTRO', product_id: 'inexistente' }]), /eliminado/);
    assert.equal((await db.query('select price from productos')).rows[0].price, '$100.00');
    await assert.rejects(call([{ ...change, expected: {} }]), /cambió/);
    await assert.rejects(call([change, { ...change, source_key: 'OTRO' }]), /duplicados/);
    await assert.rejects(call([{ ...change, amount: 1.234 }]), /decimales/);
    await call([change]);
    const saved = (await db.query('select * from productos')).rows[0];
    assert.equal(saved.price, '$200.00');
    assert.equal(saved.capacities[0].oldPrice, '');
    assert.equal(saved.capacities[1].price, '$100.00');
    assert.equal(saved.capacities[1].oldPrice, '');
    assert.equal(saved.oldPrice, null);
    assert.equal((await call([change])).rows[0].result.repeated, true);
    assert.equal((await db.query('select count(*)::int as total from catalogo_precio_importaciones')).rows[0].total, 1);
    await assert.rejects(call([{ ...change, amount: 300 }]), /otra importación/);
    await assert.rejects(call([change], '44444444-4444-4444-8444-444444444444'), /cambió/);
  } finally { await db.close(); }
});

test('automatización usa solo relaciones guardadas válidas y omite conflictos', () => {
 const targets = priceTargets([product]);
 const rows = parsePriceRows([headers, ['Samsung','Uno','LTE','1',200], ['Samsung','Dos','LTE','2',300], ['Samsung','Tres','LTE','3',400]]);
 const mappings = rows.slice(0,2).map((row,i)=>({source_key:row.key,product_id:product.id,capacity:targets[i].capacity}));
 const choices = Object.fromEntries(rows.map((row,i)=>[row.row,targets[i % 2].id]));
 assert.deepEqual([...automaticPriceSelection(rows,targets,mappings,choices).selected],[2,3]);
 assert.equal(automaticPriceSelection(rows,targets,mappings,choices).skipped,1);
 assert.equal(automaticPriceSelection(rows,targets,mappings,{...choices,2:''}).selected.size,1);
 const conflict = [...mappings,{source_key:rows[2].key,product_id:product.id,capacity:targets[0].capacity}];
 assert.deepEqual([...automaticPriceSelection(rows,targets,conflict,choices).selected],[3]);
 assert.equal(automaticPriceSelection(rows.map(r=>({...r,issue:'duplicado'})),targets,mappings,choices).selected.size,0);
 assert.equal(automaticPriceSelection(rows,[],mappings,choices).selected.size,0);
});
