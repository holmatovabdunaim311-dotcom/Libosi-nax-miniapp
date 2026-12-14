-- v9: rassilka — botni bloklagan mijozlar belgisi
alter table customers add column if not exists blocked boolean default false;
grant all on customers, kv to service_role;
