export type FaqItem = { id: string; question: string; answer: string };
export const defaultFaqItems: FaqItem[] = [
  {
    "id": "faq-1",
    "question": "¿Qué necesito para contratar una línea nueva?",
    "answer": "Identificación oficial vigente y comprobante de domicilio no mayor a 3 meses."
  },
  {
    "id": "faq-2",
    "question": "¿Puedo cambiar de plan una vez contratado?",
    "answer": "Sí, puedes subir o bajar de plan cuando lo necesites. El cambio suele aplicar a partir de tu siguiente ciclo de facturación."
  },
  {
    "id": "faq-3",
    "question": "¿Cuánto tarda el proceso de portabilidad?",
    "answer": "El proceso oficial puede tomar hasta 24 horas hábiles una vez que se valida tu solicitud ante el operador de origen."
  },
  {
    "id": "faq-4",
    "question": "¿Cómo sé si hay cobertura en mi zona?",
    "answer": "Contáctanos con tu ubicación o código postal y un asesor te confirma la cobertura disponible antes de que contrates cualquier plan."
  },
  {
    "id": "faq-5",
    "question": "¿Qué métodos de pago aceptan?",
    "answer": "Tarjeta de crédito o débito, transferencia y pago en efectivo en los puntos autorizados que te indicará tu asesor."
  }
];
export function parseFaqItems(value: unknown): FaqItem[] {
 if (!Array.isArray(value) || value.length > 100) throw new Error('Se permiten hasta 100 preguntas.');
 const ids = new Set<string>();
 return value.map((item) => {
  if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(item.id) || ids.has(item.id)) throw new Error('Identificador de pregunta inválido o repetido.');
  ids.add(item.id);
  if (typeof item.question !== 'string' || !item.question.trim() || item.question.length > 300 || typeof item.answer !== 'string' || !item.answer.trim() || item.answer.length > 5000) throw new Error('Completa cada pregunta (máximo 300 caracteres) y respuesta (máximo 5000).');
  return { id: item.id, question: item.question.trim(), answer: item.answer.trim() };
 });
}
