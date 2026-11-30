export type BusinessCard = { title: string; description: string; image: string };
export function parseBusinessContent(value: unknown): BusinessContent {
  if (!value || typeof value !== 'object') throw new Error('Contenido inválido.');
  const source = value as Record<string, unknown>;
  const text = (value: unknown, max: number, required = true): string => {
    if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw new Error(`Completa los textos y respeta el máximo de ${max} caracteres.`);
    return value.trim();
  };
  const image = (value: unknown) => {
    const path = text(value, 2048, false);
    if (path && !/^\/(?!\/)/.test(path) && !/^https:\/\/[^\s]+$/i.test(path)) throw new Error('La imagen debe ser un archivo del sitio o una dirección HTTPS.');
    return path;
  };
  const cards = (value: unknown): BusinessCard[] => {
    if (!Array.isArray(value) || value.length !== 4) throw new Error('Deben conservarse los cuatro bloques de cada sección.');
    return value.map((card) => {
      if (!card || typeof card !== 'object') throw new Error('Bloque inválido.');
      return { title: text(card.title, 120), description: text(card.description, 2000), image: image(card.image) };
    });
  };
  return { kicker: text(source.kicker, 120), title: text(source.title, 240), accent: text(source.accent, 120, false), heroImage: image(source.heroImage), contactText: text(source.contactText, 80), sectionTitle: text(source.sectionTitle, 160), serviceButton: text(source.serviceButton, 80), features: cards(source.features), solutions: cards(source.solutions) };
}
export type BusinessContent = { kicker: string; title: string; accent: string; heroImage: string; contactText: string; sectionTitle: string; serviceButton: string; features: BusinessCard[]; solutions: BusinessCard[] };
export const defaultBusinessContent: BusinessContent = {
  "kicker": "Servicios Empresariales",
  "title": "Todo lo que necesitas desde la comodidad de",
  "accent": "tu oficina",
  "heroImage": "/Empresasbackg.png",
  "contactText": "Contáctanos",
  "sectionTitle": "Las mejores soluciones",
  "serviceButton": "Cotizar este servicio",
  "features": [
    {
      "title": "Telefonía",
      "description": "Líneas empresariales con planes flexibles y atención dedicada para tu equipo de trabajo. Líneas empresariales con planes flexibles y atención dedicada para tu equipo de trabajo.",
      "image": "/stock1.png"
    },
    {
      "title": "Datos",
      "description": "Bolsas de datos compartidas entre tu organización, pensadas para el uso diario de tu negocio.",
      "image": "/stock2.png"
    },
    {
      "title": "Localización Vehicular",
      "description": "Monitorea en tiempo real la ubicación de tu flotilla y mejora la seguridad de tus unidades.",
      "image": "/stock3.png"
    },
    {
      "title": "Internet Fijo",
      "description": "Conexión estable de alta velocidad para tu oficina, sin cortes ni intermitencias.",
      "image": "/stock4.png"
    }
  ],
  "solutions": [
    {
      "title": "Conectividad Nexus",
      "description": "Facilita la colaboración y flujo de información de tu equipo laboral. Facilita la colaboración y flujo de información de tu equipo laboral.",
      "image": "/empresas/sol-conectividad.jpg"
    },
    {
      "title": "Comunicación Empresarial",
      "description": "Soluciones confiables y seguras de comunicación que eficientan procesos.",
      "image": "/empresas/sol-comunicacion.jpg"
    },
    {
      "title": "Localización y Rastreo",
      "description": "Servicios de localización para aumentar la eficiencia y seguridad.",
      "image": "/empresas/sol-localizacion.jpg"
    },
    {
      "title": "Seguridad",
      "description": "Protege la información, los dispositivos e infraestructura de tu empresa.",
      "image": "/empresas/sol-seguridad.jpg"
    }
  ]
};
