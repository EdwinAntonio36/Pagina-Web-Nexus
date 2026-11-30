-- Ejecutar después de los permisos de administradores. Reutiliza Storage del catálogo.
begin;
create table if not exists public.contenido_empresas (
 id integer primary key check (id = 1),
 content jsonb not null check (jsonb_typeof(content) = 'object'),
 revision integer not null default 1
);
insert into public.contenido_empresas(id,content) values (1, '{"kicker":"Servicios Empresariales","title":"Todo lo que necesitas desde la comodidad de","accent":"tu oficina","heroImage":"/Empresasbackg.png","contactText":"Contáctanos","sectionTitle":"Las mejores soluciones","serviceButton":"Cotizar este servicio","features":[{"title":"Telefonía","description":"Líneas empresariales con planes flexibles y atención dedicada para tu equipo de trabajo. Líneas empresariales con planes flexibles y atención dedicada para tu equipo de trabajo.","image":"/stock1.png"},{"title":"Datos","description":"Bolsas de datos compartidas entre tu organización, pensadas para el uso diario de tu negocio.","image":"/stock2.png"},{"title":"Localización Vehicular","description":"Monitorea en tiempo real la ubicación de tu flotilla y mejora la seguridad de tus unidades.","image":"/stock3.png"},{"title":"Internet Fijo","description":"Conexión estable de alta velocidad para tu oficina, sin cortes ni intermitencias.","image":"/stock4.png"}],"solutions":[{"title":"Conectividad Nexus","description":"Facilita la colaboración y flujo de información de tu equipo laboral. Facilita la colaboración y flujo de información de tu equipo laboral.","image":"/empresas/sol-conectividad.jpg"},{"title":"Comunicación Empresarial","description":"Soluciones confiables y seguras de comunicación que eficientan procesos.","image":"/empresas/sol-comunicacion.jpg"},{"title":"Localización y Rastreo","description":"Servicios de localización para aumentar la eficiencia y seguridad.","image":"/empresas/sol-localizacion.jpg"},{"title":"Seguridad","description":"Protege la información, los dispositivos e infraestructura de tu empresa.","image":"/empresas/sol-seguridad.jpg"}]}'::jsonb) on conflict (id) do nothing;
alter table public.contenido_empresas enable row level security;
revoke all on public.contenido_empresas from anon, authenticated;
grant select on public.contenido_empresas to anon, authenticated;
grant update on public.contenido_empresas to authenticated;
drop policy if exists "Lectura publica empresas" on public.contenido_empresas;
create policy "Lectura publica empresas" on public.contenido_empresas for select to anon, authenticated using (true);
drop policy if exists "Admin edita empresas" on public.contenido_empresas;
create policy "Admin edita empresas" on public.contenido_empresas for update to authenticated using (exists(select 1 from public.administradores where user_id = (select auth.uid()))) with check (exists(select 1 from public.administradores where user_id = (select auth.uid())));
commit;
