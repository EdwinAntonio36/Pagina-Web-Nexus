import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { legalDocuments, type LegalSlug } from "../lib/legalDocuments";

type Published = { slug: LegalSlug; title: string; content: string; published_at: string; version: number };
export function useLegalDocument(slug: LegalSlug) {
  const [snapshot, setSnapshot] = useState<{ slug: LegalSlug | null; data: Published | null; error: string | null }>({ slug: null, data: null, error: null });
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    void (async () => {
      try {
        const { data, error } = await supabase!.from("documentos_legales").select("slug,title,content,published_at,version").eq("slug", slug).abortSignal(controller.signal).maybeSingle();
        // Antes de instalar la tabla se conserva el texto inicial; otros fallos
        // se muestran sin presentar una versión antigua como si fuera la vigente.
        if (error && !["42P01", "PGRST205"].includes(error.code)) throw error;
        if (!cancelled) setSnapshot({ slug, data: !error && data ? data : null, error: null });
      } catch {
        if (!cancelled) setSnapshot({ slug, data: null, error: "No se pudo consultar la versión vigente. Recarga la página o contacta al responsable." });
      } finally { window.clearTimeout(timeout); }
    })();
    return () => { cancelled = true; controller.abort(); window.clearTimeout(timeout); };
  }, [slug]);
  const current = snapshot.slug === slug ? snapshot.data : null;
  return { ...(current ?? legalDocuments[slug]), published: Boolean(current), version: current?.version ?? 0, publishedAt: current?.published_at ?? null,
    loading: Boolean(supabase) && snapshot.slug !== slug, error: snapshot.slug === slug ? snapshot.error : null };
}
