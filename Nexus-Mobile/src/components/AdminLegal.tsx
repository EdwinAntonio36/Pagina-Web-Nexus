import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { validateLegalText, type LegalDraft, type LegalSlug } from "../lib/legalDocuments";
import LegalText from "./LegalText";
import "../pages/LegalPage.css";

const labels: Record<LegalSlug, string> = { privacy: "Aviso de privacidad", terms: "Términos de uso", cookies: "Cookies y almacenamiento" };
export default function AdminLegal({ onEditingChange, onBusyChange }: {
  onEditingChange: (editing: boolean) => void; onBusyChange: (busy: boolean) => void;
}) {
  const [slug, setSlug] = useState<LegalSlug>("privacy");
  const [saved, setSaved] = useState<LegalDraft | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [history, setHistory] = useState<{ title: string; content: string; version: number; published_at: string }[]>([]);
  const dirty = saved !== null && (title !== saved.title || content !== saved.content);
  useEffect(() => { onBusyChange(busy); return () => onBusyChange(false); }, [busy, onBusyChange]);
  useEffect(() => {
    onEditingChange(dirty);
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, onEditingChange]);
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    void (async () => {
      setLoading(true);
      try {
        if (!supabase) throw new Error();
        const [draft, versions] = await Promise.all([
          supabase.from("documentos_legales_borrador").select("*").eq("slug", slug).abortSignal(controller.signal).single(),
          supabase.from("documentos_legales_historial").select("title,content,version,published_at").eq("slug", slug).order("version", { ascending: false }).limit(20).abortSignal(controller.signal),
        ]);
        if (draft.error || versions.error) throw new Error();
        if (!cancelled) { setSaved(draft.data); setTitle(draft.data.title); setContent(draft.data.content); setHistory(versions.data ?? []); setError(""); }
      } catch { if (!cancelled) setError("No se pudieron cargar los documentos. Ejecuta 06-documentos-legales.sql en Supabase o vuelve a intentar."); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; controller.abort(); };
  }, [slug, refresh]);
  async function save(publish: boolean) {
    if (!saved || !supabase || busy) return;
    if (publish && !window.confirm("¿Publicar este documento? Será visible para todos los visitantes. Confirma que el responsable haya revisado el texto.")) return;
    setError(""); setNotice("");
    try {
      const payload = validateLegalText(title, content);
      setBusy(true);
      let draft = saved;
      if (dirty) {
        const { data, error: updateError } = await supabase.from("documentos_legales_borrador").update(payload)
          .eq("slug", slug).eq("revision", saved.revision).select("*").maybeSingle();
        if (updateError) throw new Error("No se pudo guardar el borrador. Revisa tu conexión y permisos.");
        if (!data) throw new Error("Otra persona modificó este documento. Copia tus cambios y pulsa Actualizar antes de volver a intentar.");
        draft = data; setSaved(data); setTitle(data.title); setContent(data.content);
      }
      if (publish) {
        const { data, error: publishError } = await supabase.rpc("publicar_documento_legal", { p_slug: slug, p_revision: draft.revision }).single<LegalDraft>();
        if (publishError || !data) throw new Error("El borrador quedó guardado, pero no se pudo publicar. Actualiza y vuelve a intentar.");
        setSaved(data); setRefresh((value) => value + 1);
      }
      setNotice(publish ? "Documento publicado. Se verá al volver a abrir la página pública. No necesitas otro despliegue." : "Borrador guardado. La versión pública no cambió.");
    } catch (saveError) { setError((saveError as Error).message); }
    finally { setBusy(false); }
  }
  return <div className="admin-legal">
    <div className="admin-heading"><div><h2>Documentos legales</h2><p>Edita, revisa y publica los textos que ven los visitantes.</p></div></div>
    <div className="admin-toolbar admin-filters"><label className="field catalog-field"><span>Documento</span><select value={slug} disabled={busy || loading} onChange={(e) => {
      if (dirty && !window.confirm("¿Descartar los cambios sin guardar?")) return;
      setSaved(null); setSlug(e.target.value as LegalSlug); setNotice(""); setError(""); setPreview(false);
    }}>{Object.entries(labels).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <button className="btn btn-line" disabled={busy || loading} onClick={() => {
        if (dirty && !window.confirm("¿Descartar los cambios sin guardar y actualizar?")) return;
        setRefresh((value) => value + 1);
      }}>Actualizar</button>
    </div>
    {error && <p role="alert" className="admin-error">{error}</p>}{notice && <p role="status" className="catalog-notice">{notice}</p>}
    {loading ? <p role="status">Cargando documento…</p> : saved && <>
      <div className="admin-card"><span className="admin-count">{saved.published_version ? `Última publicación: versión ${saved.published_version}` : "Aún no se ha publicado desde este panel"}</span>
        <p className="form-note">Guardar borrador no modifica la página pública. Publicar guarda el texto y lo hace visible. La revisión jurídica y la exactitud del contenido corresponden al responsable.</p>
        {slug === "cookies" && <p className="form-note">Editar este texto no instala ni bloquea cookies, publicidad o analítica. Describe únicamente el comportamiento real del sitio.</p>}
        <fieldset className="client-admin-fields" disabled={busy}>
          <label className="field catalog-field"><span>Título</span><input maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="field catalog-field"><span>Contenido</span><textarea className="admin-legal-editor" maxLength={100000} value={content} onChange={(e) => setContent(e.target.value)} /></label>
          <p className="form-note">Separa párrafos con una línea en blanco. Para títulos escribe ## al inicio de la línea; para listas usa - seguido de un espacio. El contenido es texto: no se ejecuta HTML.</p>
        </fieldset>
        <div className="admin-toolbar"><button className="btn btn-line" disabled={busy || !dirty} onClick={() => void save(false)}>Guardar borrador</button>
          <button className="btn btn-solid" disabled={busy} onClick={() => void save(true)}>{busy ? "Procesando…" : "Publicar documento"}</button>
          <button className="btn btn-line" aria-expanded={preview} onClick={() => setPreview((value) => !value)}>{preview ? "Ocultar vista previa" : "Vista previa"}</button></div>
      </div>
      {preview && <section className="admin-card legal-page admin-legal-preview"><h1>{title}</h1><LegalText content={content} /></section>}
      {history.length > 0 && <section className="admin-card"><h3>Historial de publicaciones</h3><p>Últimas 20 versiones. Restaurar carga el texto en el editor; después puedes revisarlo y publicarlo.</p>
        {history.map((version) => <div className="admin-legal-history" key={version.version}><span>Versión {version.version} · {new Date(version.published_at).toLocaleString("es-MX", { timeZone: "America/Mexico_City" })}</span>
          <button className="btn btn-line" disabled={busy} onClick={() => { if (window.confirm("¿Cargar esta versión en el editor? Sustituirá tus cambios sin guardar.")) { setTitle(version.title); setContent(version.content); setNotice("Versión cargada en el editor. Guarda o publica para aplicarla."); } }}>Restaurar en editor</button></div>)}
      </section>}
    </>}
  </div>;
}
