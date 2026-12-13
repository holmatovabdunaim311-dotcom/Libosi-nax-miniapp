-- «Mini app do'kon» shabloni: Supabase sxemasi (bir loyihada bir nechta do'kon bo'lishi mumkin)
-- Jadvallarga to'g'ridan-to'g'ri kirish yopiq (RLS, siyosat yo'q). Hammasi faqat quyidagi funksiyalar orqali.

create table if not exists shops (shop text primary key, admin_pin text not null, wipe_pin text not null);
create table if not exists kv (shop text, key text, value jsonb, updated_at timestamptz default now(), primary key (shop, key));
create table if not exists orders (id text primary key, shop text not null, data jsonb not null, status text, tg_id bigint, created_at timestamptz default now());
create table if not exists customers (shop text, tg_id bigint, name text, username text, lang text, phone text,
  first_seen timestamptz default now(), last_seen timestamptz default now(), visits int default 1,
  viewed jsonb default '[]', cart jsonb default '[]', cart_at timestamptz, orders int default 0, primary key (shop, tg_id));

alter table shops enable row level security;
alter table kv enable row level security;
alter table orders enable row level security;
alter table customers enable row level security;
revoke all on shops, kv, orders, customers from anon, authenticated;

create or replace function _ok(p_shop text, p_pin text) returns boolean language sql security definer set search_path=public as
$$ select exists(select 1 from shops where shop=p_shop and admin_pin=p_pin) $$;

-- Ommaviy: do'kon ma'lumotlari (tovarlar, sozlamalar)
create or replace function get_kv(p_shop text) returns jsonb language sql security definer set search_path=public as
$$ select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from kv where shop=p_shop $$;

-- Ommaviy: buyurtma berish
create or replace function place_order(p_shop text, p_id text, p_data jsonb, p_tg bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from shops where shop=p_shop) then raise exception 'shop'; end if;
  insert into orders(id, shop, data, tg_id) values (p_id, p_shop, p_data, p_tg) on conflict (id) do nothing;
  if p_tg is not null then
    update customers set orders=orders+1, cart='[]', cart_at=null,
      phone=coalesce(nullif(p_data->>'phone',''), phone) where shop=p_shop and tg_id=p_tg;
  end if;
end $$;

-- Ommaviy: mijoz o'z buyurtmalari holatini ko'radi
create or replace function order_statuses(p_shop text, p_ids text[]) returns jsonb language sql security definer set search_path=public as
$$ select coalesce(jsonb_object_agg(id, status), '{}'::jsonb) from orders where shop=p_shop and id = any(p_ids) and status is not null $$;

-- Ommaviy: tashrif / ko'rilgan tovar / savatcha
create or replace function track(p_shop text, p_tg bigint, p jsonb) returns void language plpgsql security definer set search_path=public as $$
begin
  if p_tg is null or not exists(select 1 from shops where shop=p_shop) then return; end if;
  insert into customers(shop, tg_id, name, username, lang) values (p_shop, p_tg, left(p->>'name',80), left(p->>'username',64), left(p->>'lang',8))
  on conflict (shop, tg_id) do update set
    name=coalesce(excluded.name, customers.name), username=coalesce(excluded.username, customers.username),
    lang=coalesce(excluded.lang, customers.lang), last_seen=now(),
    visits=customers.visits + case when (p->>'visit')='1' then 1 else 0 end;
  if p ? 'view' then
    update customers set viewed=(select coalesce(jsonb_agg(v),'[]') from (select v from jsonb_array_elements(jsonb_build_array(p->'view') || viewed) v limit 30) s)
    where shop=p_shop and tg_id=p_tg;
  end if;
  if p ? 'cart' then
    update customers set cart=p->'cart', cart_at=case when jsonb_array_length(p->'cart')>0 then now() else null end where shop=p_shop and tg_id=p_tg;
  end if;
end $$;

-- Admin funksiyalari (PIN bilan)
create or replace function admin_check(p_shop text, p_pin text) returns boolean language sql security definer set search_path=public as $$ select _ok(p_shop,p_pin) $$;

create or replace function admin_set(p_shop text, p_pin text, p_key text, p_value jsonb) returns void language plpgsql security definer set search_path=public as $$
begin
  if not _ok(p_shop,p_pin) then raise exception 'pin'; end if;
  insert into kv(shop,key,value,updated_at) values (p_shop,p_key,p_value,now())
  on conflict (shop,key) do update set value=excluded.value, updated_at=now();
end $$;

create or replace function admin_orders(p_shop text, p_pin text) returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if not _ok(p_shop,p_pin) then raise exception 'pin'; end if;
  return (select coalesce(jsonb_agg(data || jsonb_build_object('id',id,'status',status) order by created_at desc),'[]') from orders where shop=p_shop);
end $$;

create or replace function admin_set_status(p_shop text, p_pin text, p_id text, p_status text) returns void language plpgsql security definer set search_path=public as $$
begin
  if not _ok(p_shop,p_pin) then raise exception 'pin'; end if;
  update orders set status=p_status where shop=p_shop and id=p_id;
end $$;

create or replace function admin_customers(p_shop text, p_pin text) returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if not _ok(p_shop,p_pin) then raise exception 'pin'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(c) - 'shop' order by last_seen desc),'[]') from customers c where shop=p_shop);
end $$;

create or replace function admin_wipe(p_shop text, p_pin text, p_wipe text) returns void language plpgsql security definer set search_path=public as $$
begin
  if not _ok(p_shop,p_pin) or not exists(select 1 from shops where shop=p_shop and wipe_pin=p_wipe) then raise exception 'pin'; end if;
  insert into kv(shop,key,value) values (p_shop,'products','[]') on conflict (shop,key) do update set value='[]', updated_at=now();
end $$;

create or replace function admin_reset(p_shop text, p_pin text) returns void language plpgsql security definer set search_path=public as $$
begin
  if not _ok(p_shop,p_pin) then raise exception 'pin'; end if;
  delete from kv where shop=p_shop;
end $$;

revoke all on function _ok(text,text) from public, anon, authenticated;
grant execute on function get_kv, place_order, order_statuses, track, admin_check, admin_set, admin_orders,
  admin_set_status, admin_customers, admin_wipe, admin_reset to anon;

-- Yangi do'kon qo'shish (har mijoz uchun bitta qator):
insert into shops(shop, admin_pin, wipe_pin) values ('libosi-nav', '1234', '4321') on conflict (shop) do nothing;
