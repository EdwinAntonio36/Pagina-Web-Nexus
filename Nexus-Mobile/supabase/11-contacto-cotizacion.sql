-- Ejecutar después de los permisos de administradores.
begin;
create table if not exists public.contacto_cotizacion (
 id integer primary key check (id = 1),
 content jsonb not null check (jsonb_typeof(content) = 'object'),
 revision integer not null default 1
);
insert into public.contacto_cotizacion(id,content) values (1, '{"email":"nexusmobilemx@gmail.com","phone":"+52 442 475 0075","address":"Felipe Ángeles 225 Local C Rinconada Los Pirules. Querétaro, Qro. CP 76150"}'::jsonb) on conflict (id) do nothing;
alter table public.contacto_cotizacion enable row level security;
revoke all on public.contacto_cotizacion from anon, authenticated;
grant select on public.contacto_cotizacion to anon, authenticated;
grant update on public.contacto_cotizacion to authenticated;
drop policy if exists "Lectura publica contacto cotizacion" on public.contacto_cotizacion;
create policy "Lectura publica contacto cotizacion" on public.contacto_cotizacion for select to anon, authenticated using (true);
drop policy if exists "Admin edita contacto cotizacion" on public.contacto_cotizacion;
create policy "Admin edita contacto cotizacion" on public.contacto_cotizacion for update to authenticated using (exists(select 1 from public.administradores where user_id = (select auth.uid()))) with check (exists(select 1 from public.administradores where user_id = (select auth.uid())));
commit;
