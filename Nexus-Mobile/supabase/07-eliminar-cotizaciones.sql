-- Ejecutar en SQL Editor. Solo administradores pueden eliminar cotizaciones.
begin;
alter table public.cotizaciones enable row level security;
grant delete on public.cotizaciones to authenticated;
drop policy if exists "Admin elimina cotizaciones" on public.cotizaciones;
create policy "Admin elimina cotizaciones" on public.cotizaciones
  for delete to authenticated
  using (exists (
    select 1 from public.administradores where user_id = (select auth.uid())
  ));
commit;
