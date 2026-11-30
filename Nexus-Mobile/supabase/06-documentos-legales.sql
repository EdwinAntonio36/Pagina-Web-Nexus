-- Textos públicos publicados y borradores privados. Requiere administradores.
begin;
create table if not exists public.documentos_legales (
  slug text primary key check (slug in ('privacy','terms','cookies')),
  title text not null check (length(btrim(title)) between 1 and 160),
  content text not null check (length(btrim(content)) between 1 and 100000),
  version integer not null default 1,
  published_at timestamptz not null default now()
);
create table if not exists public.documentos_legales_borrador (
  slug text primary key check (slug in ('privacy','terms','cookies')),
  title text not null check (length(btrim(title)) between 1 and 160),
  content text not null check (length(btrim(content)) between 1 and 100000),
  revision integer not null default 1,
  published_version integer not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists public.documentos_legales_historial (
  id uuid primary key default gen_random_uuid(), slug text not null,
  title text not null, content text not null, version integer not null,
  published_at timestamptz not null, published_by uuid,
  unique(slug,version)
);
alter table public.documentos_legales enable row level security;
alter table public.documentos_legales_borrador enable row level security;
alter table public.documentos_legales_historial enable row level security;
revoke all on public.documentos_legales, public.documentos_legales_borrador, public.documentos_legales_historial from anon, authenticated;
grant select on public.documentos_legales to anon, authenticated;
grant select on public.documentos_legales_borrador, public.documentos_legales_historial to authenticated;
grant update(title,content) on public.documentos_legales_borrador to authenticated;
drop policy if exists "Leer documentos publicados" on public.documentos_legales;
create policy "Leer documentos publicados" on public.documentos_legales for select to anon, authenticated using (true);
drop policy if exists "Admin consulta borradores" on public.documentos_legales_borrador;
create policy "Admin consulta borradores" on public.documentos_legales_borrador for select to authenticated
 using (exists(select 1 from public.administradores where user_id = (select auth.uid())));
drop policy if exists "Admin edita borradores" on public.documentos_legales_borrador;
create policy "Admin edita borradores" on public.documentos_legales_borrador for update to authenticated
 using (exists(select 1 from public.administradores where user_id = (select auth.uid())))
 with check (exists(select 1 from public.administradores where user_id = (select auth.uid())));
drop policy if exists "Admin consulta historial legal" on public.documentos_legales_historial;
create policy "Admin consulta historial legal" on public.documentos_legales_historial for select to authenticated
 using (exists(select 1 from public.administradores where user_id = (select auth.uid())));

create or replace function public.revision_borrador_legal()
returns trigger language plpgsql set search_path = '' as $$
begin new.revision := old.revision + 1; new.updated_at := now(); return new; end $$;
drop trigger if exists legal_revision on public.documentos_legales_borrador;
create trigger legal_revision before update on public.documentos_legales_borrador
for each row execute function public.revision_borrador_legal();

-- La publicación solo puede hacerse por esta función; comprueba al administrador
-- en el servidor antes de usar privilegios elevados. También guarda cada versión.
create or replace function public.publicar_documento_legal(p_slug text, p_revision integer)
returns public.documentos_legales_borrador language plpgsql security definer set search_path = '' as $$
declare draft public.documentos_legales_borrador; published public.documentos_legales;
begin
  if not exists(select 1 from public.administradores where user_id = auth.uid()) then
    raise exception 'Acceso solo para administradores' using errcode = '42501';
  end if;
  select * into draft from public.documentos_legales_borrador where slug = p_slug for update;
  if not found or draft.revision <> p_revision then
    raise exception 'El borrador cambió. Actualiza antes de publicar.' using errcode = '40001';
  end if;
  insert into public.documentos_legales as d (slug,title,content)
    values (draft.slug,draft.title,draft.content)
    on conflict(slug) do update set title = excluded.title, content = excluded.content,
      version = d.version + 1, published_at = now()
    returning * into published;
  insert into public.documentos_legales_historial(slug,title,content,version,published_at,published_by)
    values(published.slug,published.title,published.content,published.version,published.published_at,auth.uid());
  update public.documentos_legales_borrador set published_version = published.version
    where slug = p_slug returning * into draft;
  return draft;
end $$;
revoke all on function public.publicar_documento_legal(text,integer) from public, anon;
grant execute on function public.publicar_documento_legal(text,integer) to authenticated;
revoke all on function public.revision_borrador_legal() from public, anon, authenticated;

insert into public.documentos_legales_borrador(slug,title,content) values
('privacy','Aviso de privacidad','## 1. Responsable y contacto

Nombre o razón social: NEXUS MOBILE SOLUTIONS SAS

Domicilio: Felipe Ángeles 225, Local C, Rinconada Los Pirules, Querétaro, Qro., C.P. 76150, México.

Correo de privacidad: cesar.balderas@miplancelular.mx (mailto:cesar.balderas@miplancelular.mx)

## 2. Información que utiliza el sitio

- Cotizaciones: nombre, teléfono, correo, interés y mensaje que envías.
- Portal: nombre o razón social, RFC, correo, cuenta de acceso e información de líneas, adendas y trámites que el administrador asocia a tu cuenta.
- Datos técnicos: información de conexión, dirección IP y datos de sesión necesarios para operar y proteger los servicios. Los identificadores utilizados para limitar intentos se almacenan como hashes temporales.Las contraseñas se gestionan mediante Supabase Auth; el panel no permite consultarlas. La página no tiene una pasarela de pagos ni solicita datos de tarjeta. No incluyas información médica, financiera ni documentos de identidad en el mensaje libre de cotización.

## 3. Finalidades

La configuración actual permite atender solicitudes de cotización, contactar al solicitante para darles seguimiento, crear y administrar el acceso al portal, mostrar la información del cliente y recuperar su contraseña. También permite proteger las cuentas y atender incidencias.

No se ha incorporado una herramienta de publicidad ni un registro a campañas de marketing. Cualquier finalidad adicional debe definirse e informarse antes de activarla.

## 4. Servicios externos y comunicación de datos

El sitio utiliza Netlify para alojamiento y Supabase para base de datos, autenticación, almacenamiento y funciones del servidor. Las fuentes se solicitan a Google Fonts y ciertas imágenes pueden provenir de los proveedores configurados por el administrador. Estas solicitudes transmiten datos técnicos de conexión a sus servidores.

La relación con operadores de telecomunicaciones, las posibles transferencias a terceros y los países de tratamiento deben ser confirmados por el responsable e incorporados a la versión final. Este borrador no presume autorización para transferir datos.

## 5. Conservación y seguridad

Los registros no se borran automáticamente por el simple hecho de cerrar sesión. El responsable debe definir y aplicar periodos de conservación según el servicio, sus obligaciones y las solicitudes de las personas titulares. Los plazos y el procedimiento de eliminación, incluidos respaldos, están pendientes de validación.

El código implementa controles de acceso por cuenta y funciones administrativas restringidas. Estas medidas requieren una configuración correcta y mantenimiento. Ningún sistema garantiza ausencia absoluta de incidentes.

## 6. Derechos y solicitudes

Puedes solicitar acceso, rectificación, cancelación u oposición al tratamiento de tus datos; también revocar el consentimiento cuando proceda o limitar usos y divulgaciones. Dirige la solicitud al correo de privacidad indicado arriba, describiendo lo que solicitas y un medio para recibir respuesta.

Incluye tu nombre, el derecho que deseas ejercer y los datos o registros relacionados. Se verificará tu identidad o representación por un canal seguro. No envíes identificaciones por formularios públicos. La respuesta y su ejecución se sujetarán a los plazos y excepciones legales aplicables.

## 7. Cookies y almacenamiento

La sesión de acceso y la confirmación del aviso se conservan en el navegador. La configuración actual no incorpora analítica ni publicidad. Puedes consultar los detalles en Cookies y almacenamiento. Borrar datos del navegador puede cerrar tu sesión; no elimina tu cuenta ni la información de la base de datos.

## 8. Cambios y atención de menores

Las modificaciones se comunicarán en esta página con su fecha. Si cambian las finalidades o se requiere un nuevo consentimiento, deberá recabarse según corresponda. El alta de cuentas la realiza el administrador; no hay autorregistro. La atención de menores requiere definir un procedimiento con sus representantes antes de recabar sus datos.

## Referencia normativa

Este borrador toma como referencia la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf). Debe revisarse contra las prácticas reales del responsable.'),
('terms','Términos de uso del sitio','## 1. Operador del sitio

Nombre o razón social: NEXUS MOBILE SOLUTIONS SAS

Domicilio: Felipe Ángeles 225, Local C, Rinconada Los Pirules, Querétaro, Qro., C.P. 76150, México.

Correo de privacidad: cesar.balderas@miplancelular.mx (mailto:cesar.balderas@miplancelular.mx)

Atención a clientes: Contactar a un asesor mediante el formulario (/cotizacion)

## 2. Alcance de la página

El sitio presenta un catálogo de equipos y servicios, recibe solicitudes de cotización y ofrece un portal de consulta para clientes dados de alta por el administrador. Actualmente no permite completar compras, efectuar pagos ni contratar planes de forma automática.

Enviar una cotización no confirma una compra, reserva, entrega ni activación. Las condiciones de una operación deben comunicarse y aceptarse mediante el proceso comercial correspondiente.

## 3. Precios, promociones y condiciones comerciales

Los precios, capacidades y promociones se muestran según el catálogo configurado por el negocio. Antes de contratar, el asesor deberá informar el importe total, impuestos, vigencia, disponibilidad y cualquier cargo o condición aplicable.

Las mensualidades anunciadas no constituyen una aprobación de crédito. Deben aclararse el plazo, costo total y requisitos antes de cualquier acuerdo. El negocio debe mantener actualizadas sus ofertas y atender posibles discrepancias respetando los derechos del consumidor.

## 4. Acceso al portal

El administrador proporciona el acceso asociado a un RFC y a un correo del cliente. Cada persona debe usar únicamente su cuenta o una para la que esté autorizada, proteger su contraseña y cerrar sesión en equipos compartidos.

El portal permite consultar información cargada por el administrador. Si encuentras errores en líneas, adendas o trámites, solicita su revisión a tu asesor. La sincronización automática con Google Sheets y las descargas de documentos no están habilitadas en esta versión.

## 5. Uso permitido

No debes intentar acceder a cuentas ajenas, eludir controles, extraer datos privados, introducir archivos maliciosos, suplantar identidades ni enviar solicitudes automatizadas abusivas. El negocio podrá restringir accesos por razones justificadas de seguridad o uso indebido, respetando las obligaciones derivadas de servicios contratados.

## 6. Materiales y marcas

Los logotipos, fotografías y marcas de fabricantes u operadores pertenecen a sus respectivos titulares. Su presencia no concede derechos de uso al visitante. El negocio debe verificar las licencias de sus materiales y las autorizaciones que sustenten sus afirmaciones comerciales.

## 7. Soporte, garantías y reclamaciones

Las condiciones de entrega, cancelación, devolución, garantía o prestación del servicio deben establecerse para cada operación antes de su aceptación. Este sitio no sustituye contratos, comprobantes ni pólizas. El negocio debe completar su canal de atención y sus procedimientos comerciales antes de ofrecer contratación en línea.

Estos términos no excluyen ni limitan derechos irrenunciables del consumidor. Los contratos y obligaciones vigentes no desaparecen por cambios en la página. Para información y orientación puedes consultar a PROFECO (https://www.gob.mx/profeco).

## 8. Privacidad y disponibilidad

El tratamiento de datos se describe en el aviso de privacidad (/privacidad). El sitio depende de servicios de alojamiento y puede tener interrupciones por mantenimiento o incidencias. El negocio deberá ofrecer un medio alternativo para atender asuntos de sus clientes.

## 9. Cambios y marco aplicable

Las actualizaciones se publicarán aquí con fecha. No modificarán retroactivamente derechos o acuerdos existentes sin el procedimiento que corresponda. Se observarán las disposiciones mexicanas aplicables y las vías de protección de las personas consumidoras.

Referencia: Ley Federal de Protección al Consumidor (https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPC.pdf).'),
('cookies','Cookies y almacenamiento','## Sesión de acceso

Supabase conserva la sesión en el navegador al iniciar sesión como cliente o administrador. No guardamos tu contraseña en localStorage. Puedes cerrar sesión desde tu cuenta.

## Confirmación de este aviso

Recordamos que lo leíste para no mostrarlo en cada visita. Puedes abrir esta información desde “Cookies y almacenamiento” en el pie del sitio.

## Analítica y publicidad

No se han incorporado herramientas de medición ni publicidad en esta versión del sitio.

## Proveedores externos

Cargamos alojamiento de Netlify, servicios de Supabase, fuentes de Google y las imágenes configuradas por el administrador. Estas solicitudes transmiten datos técnicos de conexión.

## Cómo borrar el almacenamiento

Puedes borrar los datos del sitio desde la configuración de tu navegador. Esto puede cerrar tu sesión y volver a mostrar este aviso. No elimina tu cuenta ni tus datos de la base de datos.')
on conflict(slug) do nothing;
commit;
