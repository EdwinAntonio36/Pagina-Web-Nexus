import type { CatalogProduct } from './catalogAdmin';

export const normalize = (value: unknown) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
export type PriceRow = { row: number; key: string; brand: string; model: string; sap: string; amount: number | null; issue: string };
export type PriceTarget = { id: string; productId: string; capacity: string; label: string; current: string; product: CatalogProduct };
export type PriceMapping = { source_key: string; product_id: string; capacity: string };
export const targetId = (product: string, capacity: string) => JSON.stringify([product, capacity]);
export const money = (amount: number) => `$${amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
export function parseAmount(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const text = String(value).trim().replace(/^\$\s*/, '');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(text)) return null;
  const amount = Number(text.replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) return null;
  // Excel occasionally serializes tiny floating-point tails. Reject real fractions of a cent.
  if (Math.abs(amount * 100 - Math.round(amount * 100)) > 0.00001) return null;
  return Math.round(amount * 100) / 100;
}
export function parsePriceRows(rows: unknown[][]): PriceRow[] {
  if (rows.length > 10000) throw new Error('La hoja excede el límite de 10,000 filas.');
  const priceTitle = 'PRECIO PUBLICO PROMOCION CON IVA';
  const headerIndex = rows.findIndex((row) => row.some((cell) => normalize(cell) === priceTitle));
  if (headerIndex < 0) throw new Error(`No se encontró la columna «${priceTitle}» en PREPAGO.`);
  const headers = rows[headerIndex].map(normalize);
  const column = (name: string) => {
    const indices = headers.flatMap((title, index) => title === name ? [index] : []);
    if (indices.length !== 1) throw new Error(`La columna «${name}» falta o está repetida.`);
    return indices[0];
  };
  const brandColumn = column('MARCA'), modelColumn = column('MODELO'), priceColumn = column(priceTitle);
  const sapColumn = headers.indexOf('CLAVE SAP'), technologyColumn = headers.indexOf('TECNOLOGIA');
  const result: PriceRow[] = [];
  rows.slice(headerIndex + 1).forEach((cells, offset) => {
    const brand = String(cells[brandColumn] ?? '').trim(), model = String(cells[modelColumn] ?? '').trim();
    if (!brand && !model) return;
    if (normalize(brand) === 'MARCA' && normalize(model) === 'MODELO') return;
    const amount = parseAmount(cells[priceColumn]);
    const key = [brand, model, cells[technologyColumn] ?? ''].map(normalize).join('|');
    result.push({ row: headerIndex + offset + 2, key, brand, model, sap: String(cells[sapColumn] ?? '').trim(), amount,
      issue: !brand || !model ? 'Falta marca o modelo' : amount === null ? 'Precio vacío o inválido' : '' });
  });
  const counts = new Map<string, number>();
  result.forEach((row) => counts.set(row.key, (counts.get(row.key) || 0) + 1));
  result.forEach((row) => { if (counts.get(row.key)! > 1) row.issue = 'Modelo repetido en el Excel: revisar antes de importar'; });
  if (!result.length) throw new Error('PREPAGO no contiene equipos para importar.');
  return result;
}
export function priceTargets(products: CatalogProduct[]): PriceTarget[] {
  return products.flatMap((product) => {
    const capacities = product.capacities.length ? product.capacities : [{ label: '' }];
    return capacities.map((capacity) => ({ id: targetId(product.id, capacity.label), productId: product.id, capacity: capacity.label,
      label: `${product.name}${capacity.label ? ` · ${capacity.label}` : ' · Precio general'}${product.active ? '' : ' (oculto)'}`,
      current: capacity.price || product.price, product }));
  });
}
export function suggestTarget(row: PriceRow, targets: PriceTarget[], mappings: PriceMapping[]): string {
  if (row.issue) return '';
  const saved = mappings.find((mapping) => mapping.source_key === row.key);
  if (saved) return targets.find((target) => target.id === targetId(saved.product_id, saved.capacity))?.id || '';
  const compact = (value: string) => normalize(value).replace(/[^A-Z0-9]/g, '');
  const candidates = targets.filter((target) => normalize(target.product.brand) === normalize(row.brand) &&
    [target.product.name, `${target.product.brand} ${target.product.model}`].some((name) =>
      compact(target.capacity ? `${name} ${target.capacity}` : name) === compact(row.model)));
  return candidates.length === 1 ? candidates[0].id : '';
}
export function priceSnapshot(product: CatalogProduct) {
  return { price: product.price, capacities: product.capacities, oldPrice: product.oldPrice ?? null, monthlyPayment: product.monthlyPayment ?? null };
}
export function automaticPriceSelection(rows: PriceRow[], targets: PriceTarget[], mappings: PriceMapping[], choices: Record<number, string>) {
  const candidates = rows.flatMap((row) => {
    const saved = mappings.filter((mapping) => mapping.source_key === row.key);
    if (row.issue || row.amount === null || saved.length !== 1) return [];
    const id = targetId(saved[0].product_id, saved[0].capacity);
    // No usar sugerencias nuevas ni reemplazar vinculaciones modificadas en la revisión.
    if (choices[row.row] !== id || targets.filter((target) => target.id === id).length !== 1) return [];
    return [{ row, id }];
  });
  const counts = new Map<string, number>();
  candidates.forEach(({ id }) => counts.set(id, (counts.get(id) ?? 0) + 1));
  const selected = new Set(candidates.filter(({ id }) => counts.get(id) === 1).map(({ row }) => row.row));
  return { selected, skipped: rows.length - selected.size };
}
export function buildPriceChanges(rows: PriceRow[], choices: Record<number, string>, selected: Set<number>, targets: PriceTarget[]) {
  const used = new Set<string>();
  return rows.filter((row) => selected.has(row.row)).map((row) => {
    const target = targets.find((item) => item.id === choices[row.row]);
    if (row.issue || row.amount === null || !target) throw new Error(`Revisa la fila ${row.row}: precio o destino inválido.`);
    if (used.has(target.id)) throw new Error(`Hay dos filas seleccionadas para ${target.label}. Conserva solo una.`);
    used.add(target.id);
    return { source_key: row.key, source_model: row.model, source_sap: row.sap, source_row: row.row,
      product_id: target.productId, capacity: target.capacity, amount: row.amount, expected: priceSnapshot(target.product) };
  });
}
