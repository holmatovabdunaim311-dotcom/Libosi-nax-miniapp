-- Telegram bot qo'shimchasi (schema.sql dan keyin bir marta ishga tushiriladi)
create extension if not exists pg_net;
alter table shops add column if not exists bot_token text;
alter table shops add column if not exists seller_chat bigint;
alter table shops add column if not exists hook_secret text default md5(random()::text || clock_timestamp()::text);
alter table shops add column if not exists app_url text;
alter table shops add column if not exists shop_name text;
update shops set hook_secret = md5(random()::text || clock_timestamp()::text) where hook_secret is null;
create table if not exists settings (key text primary key, value text);
alter table settings enable row level security;
revoke all on settings from anon, authenticated;
insert into settings values ('fn_url', 'https://oskqtdhtzhjyczbemivj.supabase.co/functions/v1/bot') on conflict (key) do update set value = excluded.value;

create or replace function _hook(p_shop text, body jsonb) returns void language plpgsql security definer set search_path=public as $$
declare u text; s text;
begin
  select value into u from settings where key='fn_url';
  select hook_secret into s from shops where shop=p_shop and bot_token is not null;
  if u is null or s is null then return; end if;
  perform net.http_post(url := u || '?shop=' || p_shop, body := body, headers := jsonb_build_object('Content-Type','application/json','x-hook',s));
end $$;
revoke all on function _hook(text,jsonb) from public, anon, authenticated;

create or replace function _order_trg() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op = 'INSERT' then perform _hook(new.shop, jsonb_build_object('type','order','id',new.id));
  elsif new.status is distinct from old.status then perform _hook(new.shop, jsonb_build_object('type','status','id',new.id)); end if;
  return new;
end $$;
drop trigger if exists order_hook on orders;
create trigger order_hook after insert or update of status on orders for each row execute function _order_trg();

create or replace function admin_set_bot(p_shop text, p_pin text, p_token text, p_app_url text, p_name text) returns void language plpgsql security definer set search_path=public as $$
begin
  if not _ok(p_shop,p_pin) then raise exception 'pin'; end if;
  update shops set bot_token = nullif(trim(p_token),''), app_url = p_app_url, shop_name = p_name where shop=p_shop;
  perform _hook(p_shop, jsonb_build_object('type','setup'));
end $$;

create or replace function admin_bot_status(p_shop text, p_pin text) returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if not _ok(p_shop,p_pin) then raise exception 'pin'; end if;
  return (select jsonb_build_object('token', bot_token is not null, 'seller', seller_chat is not null,
    'bot', (select value from kv where shop=p_shop and key='_botinfo')) from shops where shop=p_shop);
end $$;

-- get_kv: bot tayyorligini ham qaytaradi
create or replace function get_kv(p_shop text) returns jsonb language sql security definer set search_path=public as
$$ select coalesce((select jsonb_object_agg(key, value) from kv where shop=p_shop and key not like '\_%'), '{}'::jsonb)
   || jsonb_build_object('_bot', exists(select 1 from shops where shop=p_shop and bot_token is not null and seller_chat is not null)) $$;

grant execute on function admin_set_bot, admin_bot_status, get_kv to anon;

-- Edge function (service_role) jadvallarni o'qishi uchun (loyiha "Grant API access" o'chiq holda ochilgan bo'lsa shart)
grant usage on schema public to service_role;
grant all on shops, kv, orders, customers, settings to service_role;
