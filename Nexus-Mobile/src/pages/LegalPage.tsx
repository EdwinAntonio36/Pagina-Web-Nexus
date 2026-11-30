import { useEffect } from "react";
import { Link } from "react-router-dom";
import { legalIsDraft, legalUpdated } from "../data/legal";
import { useLegalDocument } from "../hooks/useLegalDocument";
import LegalText from "../components/LegalText";
import "./LegalPage.css";

export default function LegalPage({ type }: { type: "privacy" | "terms" }) {
  const documentData = useLegalDocument(type);
  const draft = !documentData.published && legalIsDraft;
  useEffect(() => {
    window.scrollTo(0, 0);
    if (!draft) return;
    const meta = document.createElement("meta");
    meta.name = "robots"; meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [type, draft]);
  if (documentData.loading) return <main className="legal-page"><p role="status">Cargando documento…</p></main>;
  if (documentData.error) return <main className="legal-page"><h1>Documento no disponible</h1><p role="alert">{documentData.error}</p><Link to="/">Volver al inicio</Link></main>;
  const date = documentData.publishedAt ? new Date(documentData.publishedAt).toLocaleDateString("es-MX", { timeZone: "America/Mexico_City", day: "numeric", month: "long", year: "numeric" }) : legalUpdated;
  return <main className="legal-page">
    <Link className="legal-back" to="/">← Volver al inicio</Link>
    <p className="kicker">Nexus Mobile / Mi Plan Celular</p>
    <h1>{documentData.title}</h1>
    <p className="legal-date">{documentData.published ? `Versión ${documentData.version} · Publicada el ${date}` : `Versión preparada el ${date}`}</p>
    {draft && <aside className="legal-draft" role="note"><b>Versión para revisión del responsable</b><p>Antes de adoptar estos documentos como definitivos, el negocio debe confirmar sus prácticas de conservación de datos, comunicación a terceros y condiciones comerciales.</p></aside>}
    <LegalText content={documentData.content} />
    <nav className="legal-crosslinks" aria-label="Otros documentos"><Link to={type === "privacy" ? "/terminos" : "/privacidad"}>{type === "privacy" ? "Consultar términos de uso" : "Consultar aviso de privacidad"}</Link><Link to="/cotizacion">Contactar a un asesor</Link>
      <button className="legal-inline-button" onClick={() => window.dispatchEvent(new Event("nexus:storage-details"))}>Cookies y almacenamiento</button>
    </nav>
  </main>;
}
