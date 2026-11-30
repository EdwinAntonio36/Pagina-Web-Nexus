-- Ejecutar una vez después de 01-catalogo-esquema.sql.
begin;
create table if not exists public.catalogo_precio_vinculos (
  source_key text primary key,
  product_id text not null references public.productos(id) on delete cascade,
  capacity text not null default '',
  updated_at timestamptz not null default now()
);
create table if not exists public.catalogo_precio_importaciones (
  id uuid primary key,
  created_at timestamptz not null default now(),
  user_id uuid not null,
  filename text not null,
  file_hash text not null,
  changes jsonb not null,
  before_products jsonb not null,
  after_products jsonb not null,
  total integer not null
);
alter table public.catalogo_precio_vinculos enable row level security;
alter table public.catalogo_precio_importaciones enable row level security;
revoke all on public.catalogo_precio_vinculos, public.catalogo_precio_importaciones from anon, authenticated;
grant select on public.catalogo_precio_vinculos, public.catalogo_precio_importaciones to authenticated;
drop policy if exists "Admin lee vinculos precios" on public.catalogo_precio_vinculos;
create policy "Admin lee vinculos precios" on public.catalogo_precio_vinculos for select to authenticated
  using (exists (select 1 from public.administradores where user_id = (select auth.uid())));
drop policy if exists "Admin lee historial precios" on public.catalogo_precio_importaciones;
create policy "Admin lee historial precios" on public.catalogo_precio_importaciones for select to authenticated
  using (exists (select 1 from public.administradores where user_id = (select auth.uid())));

create or replace function public.importar_precios_catalogo(
  p_id uuid, p_filename text, p_hash text, p_changes jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  item jsonb; product public.productos%rowtype; prior public.catalogo_precio_importaciones%rowtype;
  before_state jsonb := '{}'::jsonb; after_state jsonb := '{}'::jsonb;
  snapshot jsonb; caps jsonb; cap jsonb; target_label text; price_text text; amount numeric;
  product_key text; cap_index integer; updated_caps jsonb;
  base_price text; old_price text; monthly text;
begin
  if auth.uid() is null or not exists (select 1 from public.administradores where user_id = auth.uid()) then
    raise exception 'Solo un administrador puede importar precios.' using errcode = '42501';
  end if;
  if p_id is null or p_filename is null or length(p_filename) not between 1 and 240
    or p_hash is null or p_hash !~ '^[a-f0-9]{64}$'
    or p_changes is null or jsonb_typeof(p_changes) <> 'array' then
    raise exception 'Solicitud de importación inválida.';
  end if;
  if jsonb_array_length(p_changes) not between 1 and 2000 then raise exception 'Selecciona entre 1 y 2000 precios.'; end if;
  -- Serializa reintentos del mismo envío; una respuesta perdida no aplica dos veces.
  perform pg_advisory_xact_lock(hashtextextended(p_id::text, 0));
  select * into prior from public.catalogo_precio_importaciones where id = p_id;
  if found then
    if prior.user_id <> auth.uid() or prior.file_hash <> p_hash or prior.changes <> p_changes then
      raise exception 'El identificador corresponde a otra importación.';
    end if;
    return jsonb_build_object('id', prior.id, 'total', prior.total, 'repeated', true);
  end if;
  if exists (select 1 from jsonb_array_elements(p_changes) c group by c->>'product_id', c->>'capacity' having count(*) > 1)
    or exists (select 1 from jsonb_array_elements(p_changes) c group by c->>'source_key' having count(*) > 1) then
    raise exception 'Hay destinos o modelos duplicados en la selección.';
  end if;
  -- Bloqueo estable para que los lotes concurrentes no se crucen.
  perform 1 from public.productos where id in (select c->>'product_id' from jsonb_array_elements(p_changes) c) order by id for update;
  for item in select value from jsonb_array_elements(p_changes) loop
    if jsonb_typeof(item) <> 'object' or jsonb_typeof(item->'amount') is distinct from 'number'
      or coalesce(length(item->>'source_key'), 0) not between 1 and 600
      or coalesce(length(item->>'source_model'), 0) not between 1 and 300
      or jsonb_typeof(item->'capacity') is distinct from 'string' then
      raise exception 'Una fila contiene datos inválidos.';
    end if;
    amount := (item->>'amount')::numeric;
    if amount <= 0 or amount > 1000000 or amount <> round(amount, 2) then raise exception 'El precio debe ser positivo y tener hasta dos decimales.'; end if;
    select * into product from public.productos where id = item->>'product_id';
    if not found then raise exception 'Un producto fue eliminado. Vuelve a cargar la vista previa.'; end if;
    snapshot := jsonb_build_object('price', product.price, 'capacities', product.capacities, 'oldPrice', product."oldPrice", 'monthlyPayment', product."monthlyPayment");
    if snapshot is distinct from item->'expected' then
      raise exception 'El producto % cambió desde la vista previa. Vuelve a cargar el Excel.', product.name;
    end if;
    target_label := item->>'capacity';
    if (jsonb_array_length(product.capacities) = 0 and target_label <> '') or
      (jsonb_array_length(product.capacities) > 0 and (select count(*) from jsonb_array_elements(product.capacities) c where c->>'label' = target_label) <> 1) then
      raise exception 'La capacidad de % no existe o está repetida.', product.name;
    end if;
    before_state := before_state || jsonb_build_object(product.id, snapshot);
  end loop;
  for product_key in select distinct c->>'product_id' from jsonb_array_elements(p_changes) c loop
    select * into product from public.productos where id = product_key;
    base_price := product.price; old_price := product."oldPrice"; monthly := product."monthlyPayment";
    caps := '[]'::jsonb;
    -- Preserva los valores efectivos de capacidades no importadas aunque heredaran el precio base.
    for cap in select value from jsonb_array_elements(product.capacities) loop
      caps := caps || jsonb_build_array(cap || jsonb_build_object(
        'price', coalesce(nullif(cap->>'price', ''), product.price),
        'oldPrice', coalesce(cap->>'oldPrice', product."oldPrice", ''),
        'monthlyPayment', coalesce(cap->>'monthlyPayment', product."monthlyPayment", '')));
    end loop;
    for item in select value from jsonb_array_elements(p_changes) c where c->>'product_id' = product_key loop
      price_text := '$' || to_char((item->>'amount')::numeric, 'FM9,999,990.00');
      target_label := item->>'capacity';
      if jsonb_array_length(caps) = 0 then
        base_price := price_text; old_price := null; monthly := null;
      else
        updated_caps := '[]'::jsonb; cap_index := 0;
        for cap in select value from jsonb_array_elements(caps) loop
          if cap->>'label' = target_label then
            cap := cap || jsonb_build_object('price', price_text, 'oldPrice', '', 'monthlyPayment', '');
            if cap_index = 0 then base_price := price_text; end if;
          end if;
          updated_caps := updated_caps || jsonb_build_array(cap); cap_index := cap_index + 1;
        end loop;
        caps := updated_caps;
        -- Evita heredar promociones/mensualidades antiguas en una variante actualizada.
        old_price := null; monthly := null;
      end if;
      insert into public.catalogo_precio_vinculos(source_key, product_id, capacity)
        values (item->>'source_key', product_key, target_label)
        on conflict (source_key) do update set product_id = excluded.product_id, capacity = excluded.capacity, updated_at = now();
    end loop;
    update public.productos set price = base_price, capacities = caps, "oldPrice" = old_price, "monthlyPayment" = monthly where id = product_key;
    after_state := after_state || jsonb_build_object(product_key, jsonb_build_object('price', base_price, 'capacities', caps, 'oldPrice', old_price, 'monthlyPayment', monthly));
  end loop;
  insert into public.catalogo_precio_importaciones(id,user_id,filename,file_hash,changes,before_products,after_products,total)
    values(p_id,auth.uid(),p_filename,p_hash,p_changes,before_state,after_state,jsonb_array_length(p_changes));
  return jsonb_build_object('id',p_id,'total',jsonb_array_length(p_changes));
end;
$$;
revoke all on function public.importar_precios_catalogo(uuid,text,text,jsonb) from public, anon;
grant execute on function public.importar_precios_catalogo(uuid,text,text,jsonb) to authenticated;
commit;
