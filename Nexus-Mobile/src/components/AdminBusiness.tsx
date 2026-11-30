import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { defaultBusinessContent, parseBusinessContent, type BusinessContent } from '../lib/businessContent';
import CatalogImagePicker from './CatalogImagePicker';

export default function AdminBusiness({ onBusyChange, onEditingChange }: { onBusyChange: (value: boolean) => void; onEditingChange: (value: boolean) => void }) {
  const [draft, setDraft] = useState(defaultBusinessContent);
  const [saved, setSaved] = useState(defaultBusinessContent);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const busy = loading || uploading || saving;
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
        const { data, error } = await supabase.from('contenido_empresas').select('content,revision').eq('id', 1).single();
        if (error || !data) throw new Error();
        const content = parseBusinessContent(data.content);
        if (!cancelled) { setDraft(content); setSaved(content); setRevision(data.revision); setError(''); }
      } catch { if (!cancelled) setError('No se pudo cargar Empresas. Comprueba la conexión y ejecuta 09-contenido-empresas.sql en Supabase.'); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [refresh]);
  function change<K extends keyof BusinessContent>(key: K, value: BusinessContent[K]) { setDraft((previous) => ({ ...previous, [key]: value })); setNotice(''); }
  async function save() {
    if (!supabase || busy || lock.current) return;
    lock.current = true; setSaving(true); setError(''); setNotice('');
    try {
      const content = parseBusinessContent(draft);
      const { data, error } = await supabase.from('contenido_empresas').update({ content, revision: revision + 1 }).eq('id', 1).eq('revision', revision).select('revision').maybeSingle();
      if (error) throw new Error('No se pudo guardar. Comprueba la conexión y los permisos de tu cuenta.');
      if (!data) throw new Error('El contenido cambió en otra sesión. Recarga los datos antes de volver a editar.');
      setDraft(content); setSaved(content); setRevision(data.revision); setNotice('Cambios guardados. Recarga Empresas para verlos en la página.');
    } catch (failure) { setError((failure as Error).message); }
    finally { lock.current = false; setSaving(false); }
  }
  const imagePicker = (label: string, image: string, onChange: (value: string) => void) => <CatalogImagePicker label={label} images={image ? [image] : []} disabled={busy} onBusyChange={setUploading} onChange={(images) => onChange(images[0] || '')} savedLabel="Pulsa Guardar Empresas para publicar la imagen." />;
  return <div className="admin-card catalog-editor"><h2>Contenido de Empresas</h2><p>Edita la portada, los servicios y las soluciones. Las imágenes se suben desde tu dispositivo; los cambios se publican al guardar.</p>
    {error && <p role="alert" className="admin-error">{error}</p>}{notice && <p role="status" className="catalog-notice">{notice}</p>}
    <button type="button" className="btn btn-line" disabled={busy} onClick={() => { if (!dirty || window.confirm('¿Descartar tus cambios y recargar?')) { setLoading(true); setRefresh((value) => value + 1); } }}>Recargar datos</button>
    {loading ? <p role="status">Cargando contenido…</p> : revision > 0 && <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <fieldset disabled={busy}><legend>Portada y títulos</legend>
        {([['kicker', 'Texto superior', 120], ['title', 'Título principal', 240], ['accent', 'Parte destacada del título', 120], ['contactText', 'Texto del botón de contacto', 80], ['sectionTitle', 'Título de soluciones', 160], ['serviceButton', 'Texto del botón de los servicios', 80]] as const).map(([key, label, max]) => <label key={key} className="field catalog-field"><span>{label}</span><input required={key !== 'accent'} maxLength={max} value={draft[key]} onChange={(event) => change(key, event.target.value)} /></label>)}
        {imagePicker('Imagen de fondo de la portada', draft.heroImage, (value) => change('heroImage', value))}
      </fieldset>
      {(['features', 'solutions'] as const).map((group) => <fieldset disabled={busy} key={group}><legend>{group === 'features' ? 'Servicios y ventanas informativas' : 'Tarjetas de soluciones'}</legend>
        {draft[group].map((card, index) => <div className="catalog-option" key={index}><h3>{group === 'features' ? 'Servicio' : 'Solución'} {index + 1}</h3>
          <label className="field catalog-field"><span>Título</span><input required maxLength={120} value={card.title} onChange={(event) => change(group, draft[group].map((item, i) => i === index ? { ...item, title: event.target.value } : item))} /></label>
          <label className="field catalog-field"><span>Descripción</span><textarea required maxLength={2000} rows={4} value={card.description} onChange={(event) => change(group, draft[group].map((item, i) => i === index ? { ...item, description: event.target.value } : item))} /></label>
          {imagePicker('Imagen', card.image, (value) => change(group, draft[group].map((item, i) => i === index ? { ...item, image: value } : item)))}
        </div>)}
      </fieldset>)}
      <div className="admin-toolbar"><button className="btn btn-solid" disabled={busy || !dirty}>{saving ? 'Guardando…' : 'Guardar Empresas'}</button><button type="button" className="btn btn-line" disabled={busy || !dirty} onClick={() => { if (window.confirm('¿Descartar los cambios sin guardar?')) { setDraft(saved); setError(''); setNotice(''); } }}>Descartar cambios</button></div>
    </form>}
  </div>;
}
