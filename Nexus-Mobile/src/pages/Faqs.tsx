import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { defaultFaqItems, parseFaqItems, type FaqItem } from "../lib/faqContent";

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      style={{
        transform: open ? "rotate(180deg)" : "rotate(0deg)",
        transition: "transform .2s ease",
        flexShrink: 0,
      }}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function FaqAccordionItem({ item }: { item: FaqItem }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`faq-item ${open ? "open" : ""}`}>
      <button className="faq-question" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>{item.question}</span>
        <ChevronIcon open={open} />
      </button>
      {open && <p className="faq-answer" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{item.answer}</p>}
    </div>
  );
}

export default function Faqs() {
  const [faqItems, setFaqItems] = useState(defaultFaqItems);
  useEffect(() => {
    let cancelled = false;
    if (supabase) void supabase.from('contenido_faqs').select('content').eq('id', 1).single().then(({ data, error }) => {
      if (cancelled || error || !data) return;
      try { setFaqItems(parseFaqItems(data.content)); } catch { /* Mantener las preguntas originales si los datos no son válidos. */ }
    });
    return () => { cancelled = true; };
  }, []);
  return (
    <section className="faqs">
      <div className="wrap">
        <div className="faqs-head">
          <div className="kicker">Ayuda</div>
          <h1>Preguntas frecuentes</h1>
          <p>Resolvemos las dudas más comunes. Si no encuentras lo que buscas, escríbenos directamente.</p>
        </div>

        <div className="faq-list faqs-list-standalone">
          {faqItems.map((item) => (
            <FaqAccordionItem item={item} key={item.id} />
          ))}
        </div>

        <div className="faqs-cta">
          <div>
            <h3>¿No encontraste tu respuesta?</h3>
            <p>Un asesor de Nexus Mobile puede ayudarte directamente.</p>
          </div>
          <a href="/cotizacion" className="btn btn-solid">
            Contactar a un asesor
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4}>
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}