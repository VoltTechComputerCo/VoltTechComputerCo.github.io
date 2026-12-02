-- Public, narrowly scoped availability only: no supplier costs or identifiers.
create or replace function public.public_syntech_branch_stock(p_product_id text default null)
returns table(product_id text, checked_at timestamptz, jhb integer, cpt integer)
language sql stable security definer set search_path = '' set statement_timeout = '5s' as $$
 select p.id, o.last_checked,
 case when coalesce(o.metadata->'branches'->>'jhb','') ~ '^[0-9]{1,8}$' then least((o.metadata->'branches'->>'jhb')::integer,5) else null end,
 case when coalesce(o.metadata->'branches'->>'cpt','') ~ '^[0-9]{1,8}$' then least((o.metadata->'branches'->>'cpt')::integer,5) else null end
 from public.store_supplier_offers o join public.store_products p on p.id=o.product_id
 where o.supplier_id='syntech' and o.last_checked >= now() - interval '48 hours'
 and (p_product_id is null or p.id=p_product_id)
 and p.status='active' and p.visibility='public' and p.sale_mode<>'hidden' and p.is_demo=false
 and jsonb_typeof(o.metadata->'branches')='object'
$$;
revoke all on function public.public_syntech_branch_stock(text) from public;
grant execute on function public.public_syntech_branch_stock(text) to anon, authenticated, service_role;
