-- v12: parolni taxmin qilib topishni sekinlashtirish (har noto'g'ri urinish 1.5 s kutadi)
create or replace function _ok(p_shop text, p_pin text) returns boolean language plpgsql security definer set search_path=public as $$
begin
  if exists(select 1 from shops where shop=p_shop and admin_pin=p_pin) then return true; end if;
  perform pg_sleep(1.5);
  return false;
end $$;
revoke all on function _ok(text,text) from public, anon, authenticated;
