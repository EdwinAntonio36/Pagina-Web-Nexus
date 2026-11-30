import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { CatalogProduct } from '../lib/catalogAdmin';
import { automaticPriceSelection, buildPriceChanges, money, normalize, parsePriceRows, priceTargets, suggestTarget, type PriceMapping, type PriceRow, type PriceTarget } from '../lib/priceImport';
import './AdminPriceImport.css';

type Batch = { id: string; created_at: string; filename: string; total: number; user_id: string; changes: ReturnType<typeof buildPriceChanges> };
type Submission = { p_id: string; p_filename: string; p_hash: string; p_changes: ReturnType<typeof buildPriceChanges> };
const message = (error: unknown) => error && typeof error === 'object' && 'message' in error ? String(error.message) : 'No se pudo completar la operación.';

export default function AdminPriceImport({ onClose, onApplied, onBusyChange, onEditingChange }: {
  onClose: () => void; onApplied: () => void; onBusyChange: (value: boolean) => void; onEditingChange: (value: boolean) => void;
}) {
  const [rows, setRows] = useState<PriceRow[]>([]);
  const [targets, setTargets] = useState<PriceTarget[]>([]);
  const [savedMappings, setSavedMappings] = useState<PriceMapping[]>([]);
  const [choices, setChoices] = useState<Record<number, string>>({});
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [filename, setFilename] = useState('');
  const [hash, setHash] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [history, setHistory] = useState<Batch[]>([]);
  const [historyError, setHistoryError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const lock = useRef(false);
  useEffect(() => { onBusyChange(busy); return () => onBusyChange(false); }, [busy, onBusyChange]);
  useEffect(() => { onEditingChange(rows.length > 0); return () => onEditingChange(false); }, [rows.length, onEditingChange]);
  async function refreshHistory() {
    if (!supabase) return;
    const { data, error: failure } = await supabase.from('catalogo_precio_importaciones')
      .select('id,created_at,filename,total,user_id,changes').order('created_at', { ascending: false }).limit(10);
    setHistoryError(failure ? 'No se pudo leer el historial. Comprueba tu conexión, permisos y que se haya ejecutado 08-importar-precios.sql.' : '');
    if (!failure) setHistory((data ?? []) as Batch[]);
  }
  // Consulta externa al montar; las actualizaciones ocurren después de recibir la respuesta.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { void refreshHistory(); }, []);

  async function load(file?: File) {
    if (!file || lock.current || submission) return;
    if (rows.length && !window.confirm('¿Reemplazar la revisión actual por este archivo?')) return;
    lock.current = true; setBusy(true); setError(''); setNotice(''); setRows([]); setSelected(new Set());
    try {
      if (!supabase) throw new Error('Supabase no está configurado.');
      if (!/\.xlsx$/i.test(file.name) || file.size > 5 * 1024 * 1024) throw new Error('Selecciona un archivo .xlsx de hasta 5 MB.');
      const { default: readExcel } = await import('read-excel-file/browser');
      const sheets = await readExcel(file);
      const matches = sheets.filter((sheet) => normalize(sheet.sheet) === 'PREPAGO');
      if (matches.length !== 1) throw new Error('El archivo debe contener una sola hoja llamada PREPAGO.');
      const parsed = parsePriceRows(matches[0].data);
      const products: CatalogProduct[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error: failure } = await supabase.from('productos').select('*').order('id').range(offset, offset + 499);
        if (failure) throw failure;
        products.push(...(data ?? []) as CatalogProduct[]);
        if (!data || data.length < 500) break;
      }
      const mappings: PriceMapping[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error: failure } = await supabase.from('catalogo_precio_vinculos').select('source_key,product_id,capacity').order('source_key').range(offset, offset + 499);
        if (failure) throw new Error('No se pudieron cargar las vinculaciones. Comprueba tu conexión y ejecuta 08-importar-precios.sql si aún no lo has hecho.');
        mappings.push(...(data ?? []) as PriceMapping[]);
        if (!data || data.length < 500) break;
      }
      const options = priceTargets(products), suggested: Record<number, string> = {};
      parsed.forEach((row) => { suggested[row.row] = suggestTarget(row, options, mappings); });
      const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      setHash(Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join(''));
      setTargets(options); setSavedMappings(mappings); setChoices(suggested); setRows(parsed); setFilename(file.name);
      // La selección es explícita incluso cuando existe una vinculación guardada.
      setSearch(''); setPage(0);
    } catch (failure) { setError(message(failure)); }
    finally { lock.current = false; setBusy(false); }
  }
  const automatic = automaticPriceSelection(rows, targets, savedMappings, choices);
  async function apply(mode: 'manual' | 'automatic' = 'manual') {
    if (lock.current || !supabase) return;
    let payload = submission;
    try {
      if (!payload) {
        const changes = buildPriceChanges(rows, choices, mode === 'automatic' ? automatic.selected : selected, targets);
        if (!changes.length) throw new Error('Selecciona al menos un precio.');
        if (changes.length > 2000) throw new Error('Selecciona como máximo 2000 precios por importación.');
        const summary = mode === 'automatic' ? `Se aplicarán ${changes.length} precios con vinculaciones guardadas de todo el archivo, sin depender de las casillas ni del filtro. Se omitirán ${automatic.skipped} filas sin vinculación guardada válida, modificadas o con conflictos.\n\n` : '';
        if (!window.confirm(`${summary}¿Aplicar ${changes.length} precios? Se guardarán las vinculaciones. Los precios tachados y mensualidades de las variantes importadas, incluidos los generales del producto, se retirarán para evitar promociones desactualizadas.`)) return;
        payload = { p_id: crypto.randomUUID(), p_filename: filename, p_hash: hash, p_changes: changes };
        setSubmission(payload);
      }
      lock.current = true; setBusy(true); setError('');
      const { error: failure } = await supabase.rpc('importar_precios_catalogo', payload);
      if (failure) {
        // Los errores SQL son definitivos: la transacción no aplicó cambios.
        // Ante un fallo de red se conserva el mismo ID para reintentar sin duplicar.
        if (/^[0-9A-Z]{5}$/.test(failure.code ?? '') || failure.code?.startsWith('PGRST')) setSubmission(null);
        throw failure;
      }
      setSubmission(null); setRows([]); setSelected(new Set());
      setNotice(`Importación completada: ${payload.p_changes.length} precios procesados.`);
      onApplied(); await refreshHistory();
    } catch (failure) { setError(message(failure)); }
    finally { lock.current = false; setBusy(false); }
  }
  function choose(row: PriceRow, id: string) {
    setChoices((previous) => ({ ...previous, [row.row]: id }));
    setSelected((previous) => { const next = new Set(previous); next.delete(row.row); return next; });
  }
  const filtered = rows.filter((row) => normalize(`${row.brand} ${row.model} ${row.sap}`).includes(normalize(search)));
  const visible = filtered.slice(page * 40, page * 40 + 40);
  const disabled = busy || submission !== null;
  return <section className="price-import admin-card" aria-busy={busy}>
    <div className="admin-heading"><div><h2>Actualizar precios desde Excel</h2><p>Revisa y vincula cada modelo con su producto y capacidad antes de confirmar.</p></div>
      <button className="btn btn-line" disabled={busy || !!submission} onClick={() => { if (!rows.length || window.confirm('¿Salir y descartar esta revisión?')) onClose(); }}>Volver al catálogo</button></div>
    <div className="price-drop" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void load(event.dataTransfer.files[0]); }}>
      <label>Selecciona o arrastra el archivo de precios (.xlsx, máximo 5 MB)
        <input type="file" accept=".xlsx" disabled={disabled} onChange={(event) => { void load(event.target.files?.[0]); event.target.value = ''; }} /></label>
      <p>Se utiliza únicamente PREPAGO y el precio público de promoción con IVA. Las demás hojas no actualizan el catálogo.</p>
    </div>
    {busy && <p role="status">Procesando… espera antes de cerrar esta pantalla.</p>}
    {error && <p className="admin-error" role="alert">{error}</p>}
    {notice && <p className="catalog-notice" role="status">{notice}</p>}
    {submission && !busy && <p role="status">El envío está pendiente de confirmación. Pulsa Reintentar para consultar o completar el mismo envío sin duplicarlo.</p>}
    {!!rows.length && <>
      <h3>{filename}</h3><p>{rows.length} filas detectadas · {rows.filter((row) => !row.issue && choices[row.row]).length} vinculadas · {selected.size} seleccionadas.</p>
      <div className="price-drop">
        <h3>Actualización automática</h3>
        <p>{automatic.selected.size} precios listos con vinculaciones guardadas · {automatic.skipped} filas omitidas.</p>
        <p>Usa las relaciones confirmadas en importaciones anteriores. Aplica a todo el archivo, independientemente del buscador y las casillas. Omite filas inválidas, destinos duplicados y vinculaciones que hayas cambiado en esta revisión.</p>
        <button className="btn btn-solid" disabled={disabled || automatic.selected.size === 0} onClick={() => void apply('automatic')}>Actualizar precios vinculados ({automatic.selected.size})</button>
        {!automatic.selected.size && <p>Para comenzar, vincula los equipos y confirma una importación manual. Las relaciones quedarán disponibles en la siguiente carga.</p>}
      </div>
      <h3>Revisión manual</h3>
      <p>En el modo manual solo se aplican las filas seleccionadas. Verifica especialmente capacidad y tecnología. Una vinculación guardada se reutilizará en las próximas cargas.</p>
      <div className="price-actions"><label>Buscar modelo o clave SAP<input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} /></label>
        <button className="btn btn-line" disabled={disabled} onClick={() => setSelected(new Set(rows.filter((row) => !row.issue && choices[row.row]).map((row) => row.row)))}>Seleccionar vinculadas</button>
        <button className="btn btn-line" disabled={disabled} onClick={() => setSelected(new Set())}>Quitar selección</button></div>
      <div className="price-table" tabIndex={0} aria-label="Vista previa de precios"><table><thead><tr><th>Aplicar</th><th>Modelo del Excel</th><th>Producto y capacidad</th><th>Actual</th><th>Nuevo</th></tr></thead><tbody>
        {visible.map((row) => { const target = targets.find((item) => item.id === choices[row.row]); return <tr key={row.row}>
          <td><input aria-label={`Aplicar fila ${row.row}`} type="checkbox" disabled={disabled || !!row.issue || !target} checked={selected.has(row.row)} onChange={(event) => { const checked = event.target.checked; setSelected((previous) => { const next = new Set(previous); if (checked) next.add(row.row); else next.delete(row.row); return next; }); }} /></td>
          <td><strong>{row.model}</strong><small>{row.brand} · Fila {row.row}</small>{row.sap && <small>SAP: {row.sap}</small>}{row.issue && <span className="admin-error">{row.issue}</span>}</td>
          <td><select aria-label={`Destino de ${row.model}, fila ${row.row}`} value={choices[row.row] || ''} disabled={disabled || !!row.issue} onChange={(event) => choose(row, event.target.value)}><option value="">Sin vincular / ignorar</option>{targets.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></td>
          <td>{target?.current || '—'}</td><td>{row.amount === null ? 'Inválido' : money(row.amount)}</td>
        </tr>; })}</tbody></table></div>
      <div className="price-actions"><button className="btn btn-line" disabled={page === 0} onClick={() => setPage(page - 1)}>Anterior</button><span>Página {page + 1} de {Math.max(1, Math.ceil(filtered.length / 40))}</span><button className="btn btn-line" disabled={(page + 1) * 40 >= filtered.length} onClick={() => setPage(page + 1)}>Siguiente</button></div>
      <p>El precio de la primera capacidad será también el precio general del producto. Se retirarán precios tachados y mensualidades de las variantes importadas, incluidos los generales; los de las demás capacidades se conservarán.</p>
      <button className="btn btn-solid" disabled={busy || (!submission && selected.size === 0)} onClick={() => void apply()}>{submission ? 'Reintentar envío' : `Confirmar ${selected.size} precios`}</button>
    </>}
    <h3>Últimas importaciones</h3>
    {historyError && <p className="admin-error">{historyError}</p>}
    <button className="btn btn-line" disabled={busy} onClick={() => void refreshHistory()}>Actualizar historial</button>
    {!history.length && !historyError && <p>Aún no hay importaciones registradas.</p>}
    {history.map((batch) => <details key={batch.id}><summary>{new Date(batch.created_at).toLocaleString('es-MX')} · {batch.filename} · {batch.total} precios</summary>
      <p>Administrador: {batch.user_id}</p><ul>{batch.changes.map((change) => <li key={change.source_key}>{change.source_model} → {change.product_id} {change.capacity}: {change.expected.capacities.find((cap) => cap.label === change.capacity)?.price || change.expected.price} → {money(change.amount)}</li>)}</ul>
    </details>)}
  </section>;
}
