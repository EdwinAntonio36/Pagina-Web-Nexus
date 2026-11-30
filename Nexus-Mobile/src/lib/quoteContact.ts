export type QuoteContact = { email: string; phone: string; address: string };
export const defaultQuoteContact: QuoteContact = {
  "email": "nexusmobilemx@gmail.com",
  "phone": "+52 442 475 0075",
  "address": "Felipe Ángeles 225 Local C Rinconada Los Pirules. Querétaro, Qro. CP 76150"
};
export function parseQuoteContact(value: unknown): QuoteContact {
 if (!value || typeof value !== 'object') throw new Error('Datos de contacto inválidos.');
 const data = value as Record<string, unknown>;
 const text = (key: string, max: number) => { const v = data[key]; if (typeof v !== 'string' || !v.trim() || v.length > max) throw new Error('Completa todos los datos de contacto y respeta sus límites.'); return v.trim(); };
 const email = text('email', 254), phone = text('phone', 40), address = text('address', 500);
 if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Ingresa un correo válido.');
 if (!/^[+\d\s().-]+$/.test(phone) || phone.replace(/\D/g, '').length < 7 || phone.replace(/\D/g, '').length > 15) throw new Error('Ingresa un teléfono válido, de 7 a 15 dígitos.');
 return { email, phone, address };
}
