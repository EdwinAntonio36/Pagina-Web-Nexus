import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { defaultFaqItems, parseFaqItems } from "../lib/faqContent";

export default function AdminFaqs({ onBusyChange, onEditingChange }: { onBusyChange: (value: boolean) => void; onEditingChange: (value: boolean) => void }) {
  const [draft, setDraft] = useState(defaultFaqItems);
  const [saved, setSaved] = useState(defaultFaqItems);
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
        const { data, error } = await supabase.from('contenido_faqs').select('content,revision').eq('id', 1).single();
        if (error || !data) throw new Error();
        const content = parseFaqItems(data.content);
        if (!cancelled) { setDraft(content); setSaved(content); setRevision(data.revision); setError(''); }
      } catch { if (!cancelled) setError('No se pudo cargar Preguntas frecuentes. Comprueba la conexión y ejecuta 10-contenido-faqs.sql en Supabase.'); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [refresh]);
  function change(id: string, key: 'question' | 'answer', value: string) { setDraft((previous) => previous.map((item) => item.id === id ? { ...item, [key]: value } : item)); setNotice(''); }
  function move(index: number, direction: number) { setDraft((previous) => { const next = [...previous]; [next[index], next[index + direction]] = [next[index + direction], next[index]]; return next; }); setNotice(''); }
  async function save() {
    if (!supabase || busy || lock.current) return;
    lock.current = true; setSaving(true); setError(''); setNotice('');
    try {
      const content = parseFaqItems(draft);
      const { data, error } = await supabase.from('contenido_faqs').update({ content, revision: revision + 1 }).eq('id', 1).eq('revision', revision).select('revision').maybeSingle();
      if (error) throw new Error('No se pudo guardar. Comprueba la conexión y los permisos de tu cuenta.');
      if (!data) throw new Error('El contenido cambió en otra sesión. Recarga los datos antes de volver a editar.');
      setDraft(content); setSaved(content); setRevision(data.revision); setNotice('Cambios guardados. Recarga Preguntas frecuentes para verlos en la página.');
    } catch (failure) { setError((failure as Error).message); }
    finally { lock.current = false; setSaving(false); }
  }
  return <div className="admin-card catalog-editor"><h2>Preguntas frecuentes</h2><p>Agrega, edita, elimina y ordena las preguntas. Pulsa Guardar preguntas para publicarlas.</p>
    {error && <p role="alert" className="admin-error">{error}</p>}{notice && <p role="status" className="catalog-notice">{notice}</p>}
    <button type="button" className="btn btn-line" disabled={busy} onClick={() => { if (!dirty || window.confirm('¿Descartar tus cambios y recargar?')) { setLoading(true); setRefresh((value) => value + 1); } }}>Recargar datos</button>
    {loading ? <p role="status">Cargando preguntas…</p> : revision > 0 && <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <fieldset disabled={busy}><legend>{draft.length} preguntas</legend>
        {!draft.length && <p>No hay preguntas. Puedes agregar una o guardar la lista vacía.</p>}
        {draft.map((item, index) => <div className="catalog-option" key={item.id}><h3>Pregunta {index + 1}</h3>
          <label className="field catalog-field"><span>Pregunta</span><input required maxLength={300} value={item.question} onChange={(event) => change(item.id, 'question', event.target.value)} /></label>
          <label className="field catalog-field"><span>Respuesta</span><textarea required maxLength={5000} rows={4} value={item.answer} onChange={(event) => change(item.id, 'answer', event.target.value)} /></label>
          <div className="admin-toolbar">
            <button type="button" className="btn btn-line" disabled={index === 0} aria-label={`Subir pregunta ${index + 1}`} onClick={() => move(index, -1)}>Subir</button>
            <button type="button" className="btn btn-line" disabled={index === draft.length - 1} aria-label={`Bajar pregunta ${index + 1}`} onClick={() => move(index, 1)}>Bajar</button>
            <button type="button" className="btn btn-line" onClick={() => { if (window.confirm('¿Quitar esta pregunta? Se eliminará de la página al guardar.')) { setDraft((previous) => previous.filter((row) => row.id !== item.id)); setNotice(''); } }}>Eliminar pregunta</button>
          </div>
        </div>)}
        <button type="button" className="btn btn-line" disabled={draft.length >= 100} onClick={() => { setDraft((previous) => [...previous, { id: crypto.randomUUID(), question: '', answer: '' }]); setNotice(''); }}>Agregar pregunta</button>
      </fieldset>
      <div className="admin-toolbar"><button className="btn btn-solid" disabled={busy || !dirty}>{saving ? 'Guardando…' : 'Guardar preguntas'}</button><button type="button" className="btn btn-line" disabled={busy || !dirty} onClick={() => { if (window.confirm('¿Descartar los cambios sin guardar?')) { setDraft(saved); setError(''); setNotice(''); } }}>Descartar cambios</button></div>
    </form>}
  </div>;
}
