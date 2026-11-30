import defaults from "../data/legalDefaults.json";
export type LegalSlug = "privacy" | "terms" | "cookies";
export const legalDocuments = defaults;
export interface LegalDraft {
  slug: LegalSlug; title: string; content: string; revision: number;
  published_version: number; updated_at: string;
}
export function validateLegalText(title: string, content: string) {
  if (!title.trim() || title.trim().length > 160) throw new Error("El título debe tener entre 1 y 160 caracteres.");
  if (!content.trim() || content.length > 100000) throw new Error("El documento debe contener texto y no superar 100,000 caracteres.");
  return { title: title.trim(), content: content.trim() };
}
export function legalBlocks(content: string) {
  return content.split(/\n\s*\n/).map((block) => {
    const text = block.trim();
    if (text.startsWith("## ")) return { kind: "heading" as const, text: text.slice(3) };
    const lines = text.split("\n");
    if (lines.every((line) => line.startsWith("- "))) return { kind: "list" as const, lines: lines.map((line) => line.slice(2)) };
    return { kind: "paragraph" as const, text };
  }).filter((block) => block.kind !== "paragraph" || block.text);
}
