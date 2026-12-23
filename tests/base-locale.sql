-- Copie locale de la base (mêmes tables, droits et fonctions qu'en production), pour les tests seulement.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
grant usage on schema public to anon, authenticated;

drop table if exists public.recrut_docs, public.recrut_candidats, public.recrut_private cascade;
create table public.recrut_candidats (id uuid primary key, created_at timestamptz not null default now(), doc jsonb not null);
alter table public.recrut_candidats enable row level security;
create policy "recrut insert candidat" on public.recrut_candidats for insert to anon, authenticated
  with check (doc ->> 'statut' = 'nouveau' and doc ? 'answers' and pg_column_size(doc) < 400000);
revoke all on public.recrut_candidats from anon, authenticated;
grant insert on public.recrut_candidats to anon;

create table public.recrut_private (id int primary key default 1 check (id=1), pin_hash text not null, fails int not null default 0, locked_until timestamptz);
alter table public.recrut_private enable row level security;
revoke all on public.recrut_private from anon, authenticated;

create table public.recrut_docs (id uuid primary key default gen_random_uuid(), cand_id uuid not null references public.recrut_candidats(id) on delete cascade,
  label text, name text, ct text not null, data text not null, created_at timestamptz not null default now());
alter table public.recrut_docs enable row level security;
revoke all on public.recrut_docs from anon, authenticated;

create or replace function public.recrut_auth(p_pin text) returns text language plpgsql security definer set search_path='' as $$
declare r public.recrut_private%rowtype;
begin
  select * into r from public.recrut_private where id=1 for update;
  if r.locked_until is not null and r.locked_until > now() then return 'locked'; end if;
  if r.pin_hash = extensions.crypt(coalesce(p_pin,''), r.pin_hash) then
    update public.recrut_private set fails=0, locked_until=null where id=1; return 'ok';
  end if;
  if r.fails + 1 >= 8 then
    update public.recrut_private set fails=0, locked_until=now()+interval '15 minutes' where id=1; return 'locked';
  end if;
  update public.recrut_private set fails=r.fails+1 where id=1; return 'bad_pin';
end $$;

create or replace function public.recrut_merge(a jsonb, b jsonb) returns jsonb language plpgsql immutable set search_path='' as $$
declare k text; v jsonb; res jsonb := a;
begin
  if jsonb_typeof(a) is distinct from 'object' or jsonb_typeof(b) is distinct from 'object' then return b; end if;
  for k, v in select * from jsonb_each(b) loop
    if jsonb_typeof(v)='object' and jsonb_typeof(a->k)='object' then res := jsonb_set(res, array[k], public.recrut_merge(a->k, v), true);
    else res := jsonb_set(res, array[k], v, true); end if;
  end loop;
  return res;
end $$;

create or replace function public.recrut_check(p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare s text := public.recrut_auth(p_pin); begin if s='ok' then return '{"ok":true}'; end if; return jsonb_build_object('ok',false,'error',s); end $$;

create or replace function public.recrut_list(p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare s text := public.recrut_auth(p_pin); rows jsonb;
begin
  if s<>'ok' then return jsonb_build_object('ok',false,'error',s); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'doc',doc) order by created_at desc),'[]') into rows from public.recrut_candidats;
  return jsonb_build_object('ok',true,'rows',rows);
end $$;

create or replace function public.recrut_patch(p_pin text, p_id uuid, p_patch jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare s text := public.recrut_auth(p_pin);
begin
  if s<>'ok' then return jsonb_build_object('ok',false,'error',s); end if;
  update public.recrut_candidats set doc=public.recrut_merge(doc,p_patch) where id=p_id;
  if not found then return jsonb_build_object('ok',false,'error','not_found'); end if;
  return '{"ok":true}';
end $$;

create or replace function public.recrut_delete(p_pin text, p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s text := public.recrut_auth(p_pin);
begin
  if s<>'ok' then return jsonb_build_object('ok',false,'error',s); end if;
  delete from public.recrut_candidats where id=p_id; return '{"ok":true}';
end $$;

create or replace function public.recrut_set_pin(p_pin text, p_new text) returns jsonb language plpgsql security definer set search_path='' as $$
declare s text := public.recrut_auth(p_pin);
begin
  if s<>'ok' then return jsonb_build_object('ok',false,'error',s); end if;
  if p_new !~ '^[0-9]{4}$' then return '{"ok":false,"error":"format"}'; end if;
  update public.recrut_private set pin_hash=extensions.crypt(p_new,extensions.gen_salt('bf')) where id=1; return '{"ok":true}';
end $$;

create or replace function public.recrut_doc_add(p_pin text, p_cand uuid, p_label text, p_name text, p_ct text, p_data text) returns jsonb language plpgsql security definer set search_path='' as $$
declare s text := public.recrut_auth(p_pin); v uuid;
begin
  if s<>'ok' then return jsonb_build_object('ok',false,'error',s); end if;
  if p_ct not in ('image/jpeg','image/png','image/webp','application/pdf') then return '{"ok":false,"error":"type"}'; end if;
  if length(p_data) > 14000000 then return '{"ok":false,"error":"too_large"}'; end if;
  insert into public.recrut_docs(cand_id,label,name,ct,data) values (p_cand,p_label,p_name,p_ct,p_data) returning id into v;
  return jsonb_build_object('ok',true,'id',v,'ct',p_ct);
end $$;

create or replace function public.recrut_doc_get(p_pin text, p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s text := public.recrut_auth(p_pin); r record;
begin
  if s<>'ok' then return jsonb_build_object('ok',false,'error',s); end if;
  select ct,data into r from public.recrut_docs where id=p_id;
  if not found then return '{"ok":false,"error":"not_found"}'; end if;
  return jsonb_build_object('ok',true,'ct',r.ct,'data',r.data);
end $$;

create or replace function public.recrut_doc_del(p_pin text, p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s text := public.recrut_auth(p_pin);
begin
  if s<>'ok' then return jsonb_build_object('ok',false,'error',s); end if;
  delete from public.recrut_docs where id=p_id; return '{"ok":true}';
end $$;

create or replace function public.recrut_purge() returns void language sql security definer set search_path='' as $$
  delete from public.recrut_candidats where coalesce(doc->>'statut','nouveau') <> 'retenu'
   and coalesce((doc->>'keepFrom')::numeric,(doc->>'createdAt')::numeric,extract(epoch from created_at)*1000) < (extract(epoch from now())-183*86400)*1000;
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.recrut_check(text), public.recrut_list(text), public.recrut_patch(text,uuid,jsonb), public.recrut_delete(text,uuid),
  public.recrut_set_pin(text,text), public.recrut_doc_add(text,uuid,text,text,text,text), public.recrut_doc_get(text,uuid), public.recrut_doc_del(text,uuid) to anon;
insert into public.recrut_private(id,pin_hash) values (1, extensions.crypt('4826', extensions.gen_salt('bf'))) on conflict (id) do update set pin_hash=excluded.pin_hash, fails=0, locked_until=null;
