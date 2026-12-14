-- v11: do'kon egasi parollarini telefondan almashtiradi (serverda, har do'kon uchun alohida)
create or replace function admin_set_pin(p_shop text, p_pin text, p_new text, p_kind text default 'admin', p_old_wipe text default null)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not _ok(p_shop,p_pin) then raise exception 'pin'; end if;
  if p_new is null or length(p_new) < 4 or length(p_new) > 32 then raise exception 'short'; end if;
  if p_kind = 'wipe' then
    if not exists(select 1 from shops where shop=p_shop and wipe_pin=p_old_wipe) then raise exception 'wipe'; end if;
    update shops set wipe_pin=p_new where shop=p_shop;
  else
    update shops set admin_pin=p_new, wipe_pin=p_new where shop=p_shop; -- bitta parol: kirish va hammasini o'chirish
  end if;
end $$;
grant execute on function admin_set_pin(text,text,text,text,text) to anon;
-- v11b: o'chirish paroli = admin parol (foydalanuvchi qarori)
update shops set wipe_pin=admin_pin;
