-- Supabase 대시보드 > SQL Editor 에 전체를 붙여넣고 Run 하세요.
-- 테이블은 외부에서 직접 읽을 수 없고, 아래 함수 4개로만 접근합니다.
-- 편지 내용은 트리 비밀번호를 아는 사람만 xmas_read_letters 로 읽을 수 있습니다.
-- 이름이 모두 xmas_ 로 시작해서, 이미 쓰고 있는 프로젝트에 추가해도 기존 테이블과 섞이지 않습니다.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.xmas_trees (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique check (code ~ '^[a-z0-9-]{4,20}$'),
  name          text not null check (char_length(name) between 1 and 10),
  password_hash text not null,
  fail_count    int not null default 0,
  locked_until  timestamptz,
  created_at    timestamptz not null default now()
);

-- 트리 모양: line(한 줄), fill(색칠), branch(가지)
alter table public.xmas_trees add column if not exists style text not null default 'line'
  check (style in ('line','fill','branch'));

create table if not exists public.xmas_ornaments (
  id         uuid primary key default gen_random_uuid(),
  tree_id    uuid not null references public.xmas_trees(id) on delete cascade,
  slot       int  not null check (slot between 0 and 999),
  kind       text not null,
  nickname   text not null check (char_length(nickname) between 1 and 10),
  letter     text not null check (char_length(letter) between 1 and 200),
  created_at timestamptz not null default now(),
  unique (tree_id, slot)
);

-- 오너먼트 모양 20종 (종류를 늘릴 때는 이 목록에 추가하고 파일 전체를 다시 실행)
alter table public.xmas_ornaments drop constraint if exists xmas_ornaments_kind_check;
alter table public.xmas_ornaments add constraint xmas_ornaments_kind_check check (kind in (
  'bauble','star','snowman','gingerbread','candycane',
  'stocking','bell','gift','reindeer','mitten',
  'snowflake','santahat','wreath','candle','heart',
  'bird','house','cocoa','tangerine','fishbread'));

alter table public.xmas_trees     enable row level security;
alter table public.xmas_ornaments enable row level security;
revoke all on public.xmas_trees, public.xmas_ornaments from anon, authenticated;

-- 1) 트리 만들기 (예전 버전을 먼저 실행했더라도 다시 실행하면 새 버전으로 바뀝니다)
drop function if exists public.xmas_create_tree(text, text, text);
create or replace function public.xmas_create_tree(p_code text, p_style text, p_name text, p_password text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_code !~ '^[a-z0-9-]{4,20}$' or p_code in ('assets','index','favicon') then
    raise exception 'bad_code';
  end if;
  if char_length(p_password) not between 6 and 30 then
    raise exception 'bad_password';
  end if;
  insert into public.xmas_trees (code, style, name, password_hash)
  values (p_code, p_style, trim(p_name), extensions.crypt(p_password, extensions.gen_salt('bf')));
exception when unique_violation then
  raise exception 'code_taken';
end $$;

-- 2) 트리 보기 (편지 내용은 포함하지 않음)
create or replace function public.xmas_get_tree(p_code text)
returns json language plpgsql stable security definer set search_path = '' as $$
declare t public.xmas_trees;
begin
  select * into t from public.xmas_trees where code = p_code;
  if not found then raise exception 'not_found'; end if;
  return json_build_object(
    'name', t.name,
    'style', t.style,
    'ornaments', coalesce((
      select json_agg(json_build_object(
        'id', o.id, 'slot', o.slot, 'kind', o.kind, 'nickname', o.nickname) order by o.slot)
      from public.xmas_ornaments o where o.tree_id = t.id), '[]'::json));
end $$;

-- 3) 오너먼트 달기 (고른 자리가 그 사이 찼으면 빈자리로 옮겨 답니다)
create or replace function public.xmas_hang_ornament(
  p_code text, p_slot int, p_kind text, p_nickname text, p_letter text)
returns json language plpgsql security definer set search_path = '' as $$
declare v_tree uuid; v_slot int := p_slot; v_id uuid;
begin
  select id into v_tree from public.xmas_trees where code = p_code for update;
  if not found then raise exception 'not_found'; end if;

  if v_slot is null or v_slot not between 0 and 999
     or exists (select 1 from public.xmas_ornaments where tree_id = v_tree and slot = v_slot) then
    select min(s) into v_slot from generate_series(0, 999) s
    where not exists (select 1 from public.xmas_ornaments o where o.tree_id = v_tree and o.slot = s);
    if v_slot is null then raise exception 'tree_full'; end if;
  end if;

  insert into public.xmas_ornaments (tree_id, slot, kind, nickname, letter)
  values (v_tree, v_slot, p_kind, trim(p_nickname), trim(p_letter))
  returning id into v_id;

  return json_build_object('id', v_id, 'slot', v_slot, 'kind', p_kind, 'nickname', trim(p_nickname));
end $$;

-- 4) 편지 읽기 (10번 틀리면 10분 잠금)
create or replace function public.xmas_read_letters(p_code text, p_password text)
returns json language plpgsql security definer set search_path = '' as $$
declare t public.xmas_trees;
begin
  select * into t from public.xmas_trees where code = p_code for update;
  if not found then return json_build_object('error', 'not_found'); end if;
  if t.locked_until > now() then return json_build_object('error', 'locked'); end if;

  if t.password_hash is distinct from extensions.crypt(p_password, t.password_hash) then
    update public.xmas_trees set
      fail_count   = case when fail_count >= 9 then 0 else fail_count + 1 end,
      locked_until = case when fail_count >= 9 then now() + interval '10 minutes' end
    where id = t.id;
    return json_build_object('error', 'wrong_password');
  end if;

  update public.xmas_trees set fail_count = 0, locked_until = null where id = t.id;
  return json_build_object('letters', coalesce(
    (select json_object_agg(o.id, o.letter) from public.xmas_ornaments o where o.tree_id = t.id),
    '{}'::json));
end $$;

revoke execute on function
  public.xmas_create_tree(text, text, text, text), public.xmas_get_tree(text),
  public.xmas_hang_ornament(text, int, text, text, text), public.xmas_read_letters(text, text)
from public;
grant execute on function
  public.xmas_create_tree(text, text, text, text), public.xmas_get_tree(text),
  public.xmas_hang_ornament(text, int, text, text, text), public.xmas_read_letters(text, text)
to anon, authenticated;
