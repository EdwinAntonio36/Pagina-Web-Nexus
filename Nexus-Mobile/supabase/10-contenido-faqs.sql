-- Ejecutar después de los permisos de administradores.
begin;
create table if not exists public.contenido_faqs (
 id integer primary key check (id = 1),
 content jsonb not null check (jsonb_typeof(content) = 'array'),
 revision integer not null default 1
);
insert into public.contenido_faqs(id,content) values (1, '[{"id":"faq-1","question":"¿Qué necesito para contratar una línea nueva?","answer":"Identificación oficial vigente y comprobante de domicilio no mayor a 3 meses."},{"id":"faq-2","question":"¿Puedo cambiar de plan una vez contratado?","answer":"Sí, puedes subir o bajar de plan cuando lo necesites. El cambio suele aplicar a partir de tu siguiente ciclo de facturación."},{"id":"faq-3","question":"¿Cuánto tarda el proceso de portabilidad?","answer":"El proceso oficial puede tomar hasta 24 horas hábiles una vez que se valida tu solicitud ante el operador de origen."},{"id":"faq-4","question":"¿Cómo sé si hay cobertura en mi zona?","answer":"Contáctanos con tu ubicación o código postal y un asesor te confirma la cobertura disponible antes de que contrates cualquier plan."},{"id":"faq-5","question":"¿Qué métodos de pago aceptan?","answer":"Tarjeta de crédito o débito, transferencia y pago en efectivo en los puntos autorizados que te indicará tu asesor."}]'::jsonb) on conflict (id) do nothing;
alter table public.contenido_faqs enable row level security;
revoke all on public.contenido_faqs from anon, authenticated;
grant select on public.contenido_faqs to anon, authenticated;
grant update on public.contenido_faqs to authenticated;
drop policy if exists "Lectura publica faqs" on public.contenido_faqs;
create policy "Lectura publica faqs" on public.contenido_faqs for select to anon, authenticated using (true);
drop policy if exists "Admin edita faqs" on public.contenido_faqs;
create policy "Admin edita faqs" on public.contenido_faqs for update to authenticated using (exists(select 1 from public.administradores where user_id = (select auth.uid()))) with check (exists(select 1 from public.administradores where user_id = (select auth.uid())));
commit;
