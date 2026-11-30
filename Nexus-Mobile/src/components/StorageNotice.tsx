import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLegalDocument } from "../hooks/useLegalDocument";
import LegalText from "./LegalText";
import "./StorageNotice.css";

const NOTICE_KEY = "nexus-storage-notice-v1";
function acknowledged() {
  try { return window.localStorage.getItem(NOTICE_KEY) === "acknowledged"; }
  catch { return false; }
}

export default function StorageNotice() {
  const documentData = useLegalDocument("cookies");
  const [visible, setVisible] = useState(() => !acknowledged());
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const open = () => { if (!dialog.current?.open) dialog.current?.showModal(); };
    window.addEventListener("nexus:storage-details", open);
    return () => window.removeEventListener("nexus:storage-details", open);
  }, []);
  function dismiss() {
    try { window.localStorage.setItem(NOTICE_KEY, "acknowledged"); }
    catch { /* La página sigue funcionando si el navegador bloquea el almacenamiento. */ }
    setVisible(false);
    dialog.current?.close();
  }
  return <>
    {visible ? <aside className="storage-notice" aria-label="Aviso de cookies y almacenamiento">
      <div className="storage-notice-copy"><strong>Tu privacidad</strong>
        <p>Usamos almacenamiento necesario para mantener tu sesión cuando ingresas y recordar este aviso. No hemos incorporado analítica ni publicidad.</p>
      </div>
      <div className="storage-notice-actions"><button type="button" className="storage-secondary" onClick={() => dialog.current?.showModal()}>Más información</button>
        <button type="button" className="storage-primary" onClick={dismiss}>Entendido</button></div>
    </aside> : null}
    <dialog ref={dialog} className="storage-dialog" aria-labelledby={titleId}>
      <div className="storage-dialog-heading"><h2 id={titleId}>{documentData.title}</h2><button type="button" className="storage-close" aria-label="Cerrar información" onClick={() => dialog.current?.close()}>×</button></div>
      {documentData.loading ? <p role="status">Cargando información…</p> : documentData.error ? <p role="alert">{documentData.error}</p> : <LegalText content={documentData.content} />}
      <p><Link to="/privacidad" onClick={() => dialog.current?.close()}>Consultar el aviso de privacidad</Link></p>
      <button type="button" className="storage-primary" onClick={dismiss}>Entendido</button>
    </dialog>
  </>;
}
