import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { defaultQuoteContact, parseQuoteContact } from "../lib/quoteContact";

export default function AdminQuoteContact({ onBusyChange, onEditingChange }: { onBusyChange: (value: boolean) => void; onEditingChange: (value: boolean) => void }) {
  const [draft, setDraft] = useState(defaultQuoteContact);
  const [saved, setSaved] = useState(defaultQuoteContact);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const busy = loading || saving;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  useEffect(() => { onBusyChange(busy); return () => onBusyChange(false); }, [busy, onBusyChange]);
  useEffect(() => {
    onEditingChange(dirty);
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    if (dirty) window.addEventListener('beforeunload', warn);
    return () => { onEditingChange(false); window.removeEventListener('beforeunload', warn); };
  }, [dirty, onEditingChange]);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        if (!supabase) throw new Error();
        const { data, error } = await supabase.from('contacto_cotizacion').select('content,revision').eq('id', 1).single();
        if (error || !data) throw new Error();
        const content = parseQuoteContact(data.content);
        if (!cancelled) { setDraft(content); setSaved(content); setRevision(data.revision); setError(''); }
      } catch { if (!cancelled) setError('No se pudo cargar Contacto de cotización. Comprueba la conexión y ejecuta 11-contacto-cotizacion.sql en Supabase.'); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [refresh]);
  function change(key: 'email' | 'phone' | 'address', value: string) { setDraft((previous) => ({ ...previous, [key]: value })); setNotice(''); }
  async function save() {
    if (!supabase || busy || lock.current) return;
    lock.current = true; setSaving(true); setError(''); setNotice('');
    try {
      const content = parseQuoteContact(draft);
      const { data, error } = await supabase.from('contacto_cotizacion').update({ content, revision: revision + 1 }).eq('id', 1).eq('revision', revision).select('revision').maybeSingle();
      if (error) throw new Error('No se pudo guardar. Comprueba la conexión y los permisos de tu cuenta.');
      if (!data) throw new Error('El contenido cambió en otra sesión. Recarga los datos antes de volver a editar.');
      setDraft(content); setSaved(content); setRevision(data.revision); setNotice('Cambios guardados. Recarga Contacto de cotización para verlos en la página.');
    } catch (failure) { setError((failure as Error).message); }
    finally { lock.current = false; setSaving(false); }
  }
  return <div className="admin-card catalog-editor"><h2>Contacto de cotización</h2><p>Edita el correo, teléfono y dirección que aparecen a la izquierda del formulario de Cotización.</p>
    {error && <p role="alert" className="admin-error">{error}</p>}{notice && <p role="status" className="catalog-notice">{notice}</p>}
    <button type="button" className="btn btn-line" disabled={busy} onClick={() => { if (!dirty || window.confirm('¿Descartar tus cambios y recargar?')) { setLoading(true); setRefresh((value) => value + 1); } }}>Recargar datos</button>
    {loading ? <p role="status">Cargando contacto…</p> : revision > 0 && <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <fieldset disabled={busy}><legend>Datos de contacto</legend>
        <label className="field catalog-field"><span>Correo</span><input type="email" required maxLength={254} value={draft.email} onChange={(event) => change('email', event.target.value)} /></label>
        <label className="field catalog-field"><span>Teléfono / WhatsApp</span><input type="tel" required maxLength={40} value={draft.phone} onChange={(event) => change('phone', event.target.value)} /></label>
        <label className="field catalog-field"><span>Dirección de la sucursal</span><textarea required maxLength={500} rows={3} value={draft.address} onChange={(event) => change('address', event.target.value)} /></label>
      </fieldset>
      <div className="admin-toolbar"><button className="btn btn-solid" disabled={busy || !dirty}>{saving ? 'Guardando…' : 'Guardar contacto'}</button><button type="button" className="btn btn-line" disabled={busy || !dirty} onClick={() => { if (window.confirm('¿Descartar los cambios sin guardar?')) { setDraft(saved); setError(''); setNotice(''); } }}>Descartar cambios</button></div>
    </form>}
  </div>;
}
