export interface ChatAction { label: string; to: string; }
export interface ChatReply { text: string; actions?: ChatAction[]; }
export interface ChatTransport { send(text: string, signal: AbortSignal): Promise<ChatReply>; }

// Adaptador local. Sustituir por una llamada al backend cuando el proveedor
// confirme su API; ninguna clave privada debe agregarse al navegador.
export function demoReply(input: string): ChatReply {
  const text = input.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/precio|equipo|celular|telefono|catalogo/.test(text)) return {
    text: "Puedes explorar los equipos y sus precios en nuestro catálogo. Esta demostración no consulta precios ni disponibilidad en tiempo real.",
    actions: [{ label: "Ver equipos", to: "/equipos" }],
  };
  if (/asesor|humano|cotiza|contacto|comprar|plan/.test(text)) return {
    text: "Para recibir atención real, completa el formulario de cotización. Este chat de demostración no envía mensajes a un asesor ni genera solicitudes.",
    actions: [{ label: "Solicitar cotización", to: "/cotizacion" }],
  };
  if (/linea|cuenta|cliente|rfc|tramite/.test(text)) return {
    text: "La información de tus líneas y trámites está en el portal de clientes. No compartas contraseñas, RFC ni documentos en este chat de demostración.",
    actions: [{ label: "Ir al portal", to: "/clientes" }],
  };
  return { text: "Esta es una demostración de la interfaz, con respuestas de ejemplo. Puedes probar “Ver equipos” o “Hablar con un asesor”. Cuando conectemos al proveedor, aquí aparecerán sus respuestas reales.",
    actions: [{ label: "Preguntas frecuentes", to: "/faqs" }, { label: "Contactar a un asesor", to: "/cotizacion" }] };
}

export const chatTransport: ChatTransport = {
  async send(text, signal) {
    if (!text.trim() || text.length > 500) throw new Error("Escribe un mensaje de entre 1 y 500 caracteres.");
    await new Promise<void>((resolve, reject) => {
      if (signal.aborted) { reject(new DOMException("Cancelado", "AbortError")); return; }
      const cancel = () => { clearTimeout(timer); reject(new DOMException("Cancelado", "AbortError")); };
      const timer = setTimeout(() => { signal.removeEventListener("abort", cancel); resolve(); }, 600);
      signal.addEventListener("abort", cancel, { once: true });
    });
    return demoReply(text);
  },
};
