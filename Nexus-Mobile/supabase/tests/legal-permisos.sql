-- Ejecutar después de 06-documentos-legales.sql. No deja cambios: termina en rollback.
begin;
select set_config('legal.test.admin', (select user_id::text from public.administradores limit 1), true);
do $$ begin
  if coalesce(current_setting('legal.test.admin'), '') = '' then raise exception 'Se requiere un administrador para esta prueba'; end if;
end $$;
set local role anon;
do $$ begin
  perform slug from public.documentos_legales;
  begin perform slug from public.documentos_legales_borrador;
    raise exception 'Un visitante puede consultar borradores';
  exception when insufficient_privilege then null; end;
  begin perform public.publicar_documento_legal('privacy',1);
    raise exception 'Un visitante puede publicar';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','aa000000-0000-4000-8000-000000000099',true);
do $$ declare total integer; begin
  select count(*) into total from public.documentos_legales_borrador;
  if total <> 0 then raise exception 'Un cliente puede leer borradores'; end if;
  update public.documentos_legales_borrador set title='Cambio no autorizado' where slug='privacy';
  get diagnostics total = row_count;
  if total <> 0 then raise exception 'Un cliente puede editar borradores'; end if;
  begin perform public.publicar_documento_legal('privacy',1);
    raise exception 'Un cliente puede publicar';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub',current_setting('legal.test.admin'),true);
do $$
declare draft public.documentos_legales_borrador; total integer; previous_version integer;
begin
  select * into draft from public.documentos_legales_borrador where slug='privacy';
  if not found then raise exception 'Falta el borrador inicial'; end if;
  select coalesce(max(version),0) into previous_version from public.documentos_legales where slug='privacy';
  update public.documentos_legales_borrador set content = content || E'\n\nPrueba temporal de publicación.'
    where slug='privacy' returning * into draft;
  begin perform public.publicar_documento_legal('privacy',draft.revision-1);
    raise exception 'Se aceptó una revisión antigua';
  exception when serialization_failure then null; end;
  perform public.publicar_documento_legal('privacy',draft.revision);
  select count(*) into total from public.documentos_legales where slug='privacy' and version=previous_version+1;
  if total <> 1 then raise exception 'No se publicó la nueva versión'; end if;
  select count(*) into total from public.documentos_legales_historial where slug='privacy' and version=previous_version+1;
  if total <> 1 then raise exception 'No se guardó historial'; end if;
end $$;
reset role;
rollback;
