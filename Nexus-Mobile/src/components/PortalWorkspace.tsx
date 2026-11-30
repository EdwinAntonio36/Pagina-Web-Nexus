import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { ClientProfile, ClientRecord, PortalSection } from "../lib/clientPortal";
import "./PortalWorkspace.css";

const sections = ["Dashboard", "Adendum", "Trámites", "Control", "Historial", "Ayuda"] as const;
type View = typeof sections[number];
const icons = ["M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z", "M8 4H4v18h16V4h-4 M8 2h8v5H8z M8 12h8 M8 16h8", "M9 11l3 3L22 4 M20 12v8H4V4h10", "M7 2h10v20H7z M10 18h4", "M3 12a9 9 0 1 0 3-7 M3 3v5h5 M12 7v5l3 2", "M9 9a3 3 0 1 1 4 3l-1 2 M12 17v1"];
function Icon({ index }: { index: number }) { return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[index]} /></svg>; }
const closed = (record: ClientRecord) => /^(completad[oa]|concluid[oa]|cerrad[oa]|cancelad[oa]|finalizad[oa]|atendid[oa])$/i.test(record.estado.trim());
const date = (value?: string | null) => value ? new Date(`${value}T12:00:00`).toLocaleDateString("es-MX") : "Sin fecha";

export default function PortalWorkspace({ profile, records, error, busy, onRefresh, onLogout }: {
  profile: ClientProfile; records: Record<PortalSection, ClientRecord[]>; error: string; busy: boolean;
  onRefresh: () => void; onLogout: () => void;
}) {
  const [view, setView] = useState<View>("Dashboard");
  const [search, setSearch] = useState("");
  const [linesVisible, setLinesVisible] = useState(false);
  const open = records.tramites.filter((record) => !closed(record));
  const history = records.tramites.filter(closed).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  const filtered = records.lineas.filter((record) => [record.numero, record.plan, record.estado, record.notas].join(" ").toLocaleLowerCase("es").includes(search.toLocaleLowerCase("es")));
  function navigate(next: View) { setView(next); setSearch(""); setLinesVisible(false); }
  const latest = records.adendas.map((record) => record.fecha).filter(Boolean).sort().at(-1);
  return <section className="nexus-workspace" aria-label="Portal de clientes">
    <div className="np-bar">
      <div className="np-brand"><img src="/portal-logo-nexus.png" alt="Nexus" /><span>Portal de cliente</span></div>
      <nav aria-label="Secciones del portal">{sections.map((item, index) => <button key={item} aria-current={view === item ? "page" : undefined} onClick={() => navigate(item)}><Icon index={index} />{item}{item === "Trámites" && open.length > 0 && <small>{open.length}</small>}</button>)}</nav>
      <div className="np-user"><i aria-hidden="true" /><span title={profile.nombre}>{profile.nombre}</span><button disabled={busy} onClick={onLogout}>{busy ? "Saliendo…" : "Salir"}</button></div>
    </div>
    <div className="np-content">
      <div className="np-tools"><Link to="/clientes/recuperar">Cambiar contraseña</Link><button onClick={onRefresh}>Actualizar información</button></div>
      {error && <p className="client-error" role="alert">{error}</p>}
      {view === "Dashboard" && <>
        <div className="np-card np-customer"><div><span className="np-eyebrow">Cliente</span><h1>{profile.nombre}</h1><p>RFC {profile.rfc}{latest && ` · Último adendum ${date(latest)}`}</p></div>
          <div className="np-actions"><button onClick={() => navigate("Ayuda")}>Solicitar facturas</button><button onClick={() => navigate("Adendum")}>Adendum</button><button onClick={() => navigate("Ayuda")}>Ticket</button></div>
        </div>
        <div className="np-kpis">
          <Metric index={3} value={records.lineas.length} label="Total de líneas" action="Ver tabla de líneas" onClick={() => setLinesVisible((value) => !value)} />
          <Metric index={4} value="—" label="Líneas para renovación" detail="Fechas de renovación no disponibles" />
          <Metric index={2} value={open.length} label="Trámites abiertos" action="Consultar trámites" onClick={() => navigate("Trámites")} />
          <Metric index={5} value="—" label="Tickets abiertos" detail="Servicio de tickets no conectado" />
        </div>
        {linesVisible && <div className="np-card np-panel"><div className="np-title-row"><h2>Tus líneas</h2><button onClick={() => setLinesVisible(false)}>Cerrar tabla</button></div><LineTable rows={filtered} search={search} onSearch={setSearch} /></div>}
        <div className="np-columns"><div className="np-card np-panel"><h2>Resumen de cuentas padre</h2><div className="np-table-wrap"><table><thead><tr>{["Región", "Cta padre", "Líneas", "Para renovar", "Ciclo de corte"].map((title) => <th key={title}>{title}</th>)}</tr></thead><tbody><tr><td colSpan={5}>La información de cuentas padre aún no está disponible.</td></tr></tbody></table></div></div>
          <div className="np-stack"><div className="np-card np-panel"><h2>Trámites abiertos</h2>{open.length ? open.slice(0, 6).map((record) => <button className="np-request" key={record.id} onClick={() => navigate("Trámites")}><span>{record.titulo}</span><span className="np-badge">{record.estado}</span><small>{date(record.fecha)}</small></button>) : <Empty>No tienes trámites abiertos.</Empty>}</div><div className="np-card np-panel"><h2>Tickets abiertos</h2><Empty>El seguimiento de tickets estará disponible cuando se conecte el servicio de atención.</Empty></div></div>
        </div>
      </>}
      {view === "Adendum" && <><Heading title="Adendum" subtitle={`${profile.nombre} · RFC ${profile.rfc} · Último adendum: ${date(latest)}`} /><LineTable rows={filtered} search={search} onSearch={setSearch} /><h2 className="np-section-title">Reportes de adendum</h2><RecordList records={records.adendas} empty="Aún no tienes reportes de adendum disponibles." /></>}
      {view === "Trámites" && <><Heading title="Trámites" subtitle="Consulta el estado de tus solicitudes. Abre cada trámite para ver su detalle." /><RecordList records={open} empty="No tienes trámites abiertos por el momento." /></>}
      {view === "Historial" && <><Heading title="Historial" subtitle="Trámites concluidos y cancelados, del más reciente al más antiguo." /><RecordList records={history} empty="Aún no hay movimientos en tu historial." /></>}
      {view === "Control" && <><Heading title="Control" subtitle="Consulta las líneas y los planes asociados a tu cuenta." /><LineTable rows={filtered} search={search} onSearch={setSearch} /><div className="np-card np-panel np-control-note"><h2>Asignación de equipos y usuarios</h2><Empty>La asignación de equipos, IMEI y usuarios estará disponible cuando tu asesor incorpore esa información a tu cuenta.</Empty></div></>}
      {view === "Ayuda" && <><Heading title="Ayuda" subtitle="Contacta a tu asesor para solicitar atención sobre estos temas." /><div className="np-help-grid">{[
        ["Solicitar factura", "Solicita la factura del periodo o el reenvío de una anterior."], ["Línea suspendida", "Reporta una línea que dejó de funcionar o fue suspendida."], ["Roaming internacional", "Consulta la activación del servicio para viajar fuera del país."], ["Cambio de plan", "Solicita una revisión del plan de una o varias líneas."], ["Cancelación de líneas", "Consulta las condiciones y el proceso para dar de baja una línea."], ["Ticket de soporte", "Comunica a tu asesor el número de línea y una descripción del problema."],
      ].map(([title, text], index) => <article className="np-card np-help" key={title}><div className="np-icon"><Icon index={index} /></div><h2>{title}</h2><p>{text}</p><span>Atención mediante tu asesor</span></article>)}</div></>}
    </div>
  </section>;
}
function Heading({ title, subtitle }: { title: string; subtitle: string }) { return <div className="np-heading"><h1>{title}</h1><p>{subtitle}</p></div>; }
function Empty({ children }: { children: ReactNode }) { return <p className="np-empty">{children}</p>; }
function Metric({ index, value, label, detail, action, onClick }: { index: number; value: number | string; label: string; detail?: string; action?: string; onClick?: () => void }) {
  return <article className={`np-card np-metric np-color-${index}`}><div className="np-icon"><Icon index={index} /></div><strong>{value}</strong><span>{label}</span>{action && <button onClick={onClick}>{action}</button>}{detail && <small>{detail}</small>}</article>;
}
function LineTable({ rows, search, onSearch }: { rows: ClientRecord[]; search: string; onSearch: (value: string) => void }) {
  return <><div className="np-filters"><input type="search" aria-label="Buscar líneas" placeholder="Buscar número, plan o estado…" value={search} onChange={(event) => onSearch(event.target.value)} /><span>{rows.length} línea(s)</span></div><div className="np-table-wrap np-lines"><table><thead><tr><th>Número</th><th>Plan</th><th>Estado</th><th>Notas</th></tr></thead><tbody>{rows.map((record) => <tr key={record.id}><td>{record.numero}</td><td>{record.plan || "—"}</td><td>{record.estado}</td><td className="np-notes">{record.notas || "—"}</td></tr>)}{!rows.length && <tr><td colSpan={4}>No hay líneas que mostrar{search ? " para esta búsqueda" : " en tu cuenta"}.</td></tr>}</tbody></table></div></>;
}
function RecordList({ records, empty }: { records: ClientRecord[]; empty: string }) {
  if (!records.length) return <div className="np-card np-panel"><Empty>{empty}</Empty></div>;
  return <div className="np-stack">{records.map((record) => <details className="np-card np-record" key={record.id}><summary><span>{record.titulo || record.numero}<small>{date(record.fecha)}</small></span><span className="np-badge">{record.estado}</span></summary><div className="np-notes">{record.notas || "Sin información adicional."}</div></details>)}</div>;
}
