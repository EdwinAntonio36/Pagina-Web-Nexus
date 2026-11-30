import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { chatTransport, type ChatReply } from "../lib/chatTransport";
import "./ChatDemo.css";

interface Message extends ChatReply { id: number; author: "user" | "assistant"; }
const welcome: Message = { id: 0, author: "assistant", text: "¡Hola! Soy la demostración del asistente de Nexus. Prueba cómo se verá el chat; todavía no estoy conectado a un proveedor. ¿Qué te gustaría consultar?" };

export default function ChatDemo() {
  const { pathname } = useLocation();
  const enabled = import.meta.env.DEV || import.meta.env.VITE_CHAT_DEMO_ENABLED === "true";
  if (!enabled || /^\/(admin|clientes)(\/|$)/.test(pathname)) return null;
  return <ChatPanel />;
}

function ChatPanel() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([welcome]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const titleId = useId();
  const panelId = useId();
  const launcher = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  useEffect(() => { if (open && log.current) log.current.scrollTop = log.current.scrollHeight; }, [messages, sending, open]);
  function close() { setOpen(false); launcher.current?.focus(); }
  async function send(text: string) {
    const value = text.trim();
    if (!value || value.length > 500 || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setInput(""); setError(""); setSending(true);
    const userMessage: Message = { id: nextId.current++, author: "user", text: value };
    setMessages((previous) => [...previous, userMessage].slice(-40));
    try {
      const reply = await chatTransport.send(value, controller.signal);
      if (!controller.signal.aborted) {
        const replyMessage: Message = { ...reply, id: nextId.current++, author: "assistant" };
        setMessages((previous) => [...previous, replyMessage].slice(-40));
      }
    } catch {
      if (!controller.signal.aborted) { setError("No se pudo mostrar la respuesta. Tu mensaje quedó en el campo para volver a intentarlo."); setInput(value); }
    } finally {
      if (!controller.signal.aborted) { setSending(false); pending.current = null; }
    }
  }
  function submit(event: FormEvent) { event.preventDefault(); void send(input); }
  return <div className="nexus-chat">
    {open && <section className="nexus-chat-panel" id={panelId} role="dialog" aria-modal="false" aria-labelledby={titleId}
      onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); close(); } }}>
      <div className="nexus-chat-heading"><span className="nexus-chat-avatar" aria-hidden="true">N</span>
        <div><h2 id={titleId}>Asistente Nexus</h2><span>Vista de demostración</span></div>
        <button type="button" className="nexus-chat-close" onClick={close} aria-label="Cerrar chat">×</button>
      </div>
      <p className="nexus-chat-disclaimer">DEMO · Respuestas de ejemplo. No hay un asesor conectado y tus mensajes no se envían a terceros.</p>
      <div className="nexus-chat-log" ref={log} role="log" aria-label="Conversación de demostración" aria-live="polite" aria-relevant="additions">
        {messages.map((message) => <div key={message.id} className={`nexus-chat-message is-${message.author}`}>
          <span className="nexus-chat-sender">{message.author === "user" ? "Tú" : "Nexus · Demo"}</span><p>{message.text}</p>
          {message.actions && <div className="nexus-chat-links">{message.actions.map((action) => <Link key={action.to} to={action.to} onClick={close}>{action.label} <span aria-hidden="true">↗</span></Link>)}</div>}
        </div>)}
        {sending && <p className="nexus-chat-typing" role="status">Preparando respuesta de ejemplo…</p>}
      </div>
      <div className="nexus-chat-suggestions"><button type="button" disabled={sending} onClick={() => void send("Ver equipos")}>Ver equipos</button><button type="button" disabled={sending} onClick={() => void send("Hablar con un asesor")}>Hablar con un asesor</button></div>
      <form className="nexus-chat-form" onSubmit={submit}>
        {error && <p role="alert" className="nexus-chat-error">{error}</p>}
        <label className="nexus-chat-label" htmlFor={`${panelId}-message`}>Mensaje de prueba</label>
        <div className="nexus-chat-input"><textarea id={`${panelId}-message`} ref={inputRef} maxLength={500} rows={2} value={input} disabled={sending}
          placeholder="Escribe un mensaje de prueba…" onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(input); }
          }} />
          <button type="submit" disabled={sending || !input.trim()} aria-label="Enviar mensaje de prueba"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m3 3 19 9-19 9 4-9-4-9Z M7 12h15" /></svg></button>
        </div>
        <div className="nexus-chat-foot"><span>No compartas datos personales.</span><button type="button" disabled={sending} onClick={() => { setMessages([welcome]); setInput(""); setError(""); inputRef.current?.focus(); }}>Limpiar chat</button></div>
      </form>
    </section>}
    <button ref={launcher} type="button" className="nexus-chat-launcher" aria-label={open ? "Cerrar chat de demostración" : "Abrir chat de demostración"}
      aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => open ? close() : setOpen(true)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-3 3V11.5A8.5 8.5 0 0 1 9.5 3h3a8.5 8.5 0 0 1 8.5 8.5Z M7 11h10 M7 15h6" /></svg><span>Chat <small>Demo</small></span>
    </button>
  </div>;
}
