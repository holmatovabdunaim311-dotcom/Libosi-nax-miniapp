-- v7: rasm/video saqlash (Supabase Storage, ommaviy o'qish) va buyurtmada qoldiqni kamaytirish
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function place_order(p_shop text, p_id text, p_data jsonb, p_tg bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from shops where shop=p_shop) then raise exception 'shop'; end if;
  insert into orders(id, shop, data, tg_id) values (p_id, p_shop, p_data, p_tg) on conflict (id) do nothing;
  if not found then return; end if;
  -- qoldiqni kamaytirish
  update kv set updated_at = now(), value = (
    select coalesce(jsonb_agg(case when q.n is null then x else jsonb_set(x, '{stock}', to_jsonb(greatest(0, coalesce((x->>'stock')::int, 0) - q.n))) end order by ord), '[]'::jsonb)
    from jsonb_array_elements(value) with ordinality as e(x, ord)
    left join lateral (select sum((i->>'qty')::int) n from jsonb_array_elements(p_data->'items') i where (i->>'id') = (x->>'id')) q on true)
  where shop=p_shop and key='products' and jsonb_typeof(value)='array';
  if p_tg is not null then
    update customers set orders=orders+1, cart='[]', cart_at=null,
      phone=coalesce(nullif(p_data->>'phone',''), phone) where shop=p_shop and tg_id=p_tg;
  end if;
end $$;
grant execute on function place_order to anon;
