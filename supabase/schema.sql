-- Supabase 대시보드 > SQL Editor 에 전체를 붙여넣고 Run 하세요.
-- 여러 번 실행해도 됩니다. 이미 있는 트리와 편지는 그대로 남습니다.
-- 이름이 모두 xmas_ 로 시작해서, 이미 쓰고 있는 프로젝트에 추가해도 기존 테이블과 섞이지 않습니다.
--
-- 테이블은 외부에서 직접 읽을 수 없고, 아래 함수 4개로만 접근합니다.
-- 접속한 브라우저는 p_browser(브라우저마다 만든 비밀 ID)로 알아보고, DB 에는 해시만 저장합니다.
-- 편지는 트리를 만든(또는 비밀번호를 맞힌) 브라우저와 그 편지를 쓴 브라우저에게만 내려보냅니다.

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

-- 편지를 쓴 브라우저
alter table public.xmas_ornaments add column if not exists writer_hash text;

-- 끌어다 놓은 자리 (트리 그림 안에서 %). 비어 있으면 slot 번호의 정해진 자리를 씁니다
alter table public.xmas_ornaments add column if not exists x real check (x between 0 and 100);
alter table public.xmas_ornaments add column if not exists y real check (y between 0 and 100);

-- 쓴 사람이 "12월 25일에 열기"를 골랐는지
alter table public.xmas_ornaments add column if not exists sealed boolean not null default false;

-- 트리 주인으로 확인된 브라우저 (만든 브라우저 + 비밀번호를 맞힌 브라우저)
create table if not exists public.xmas_tree_owners (
  tree_id      uuid not null references public.xmas_trees(id) on delete cascade,
  browser_hash text not null,
  created_at   timestamptz not null default now(),
  primary key (tree_id, browser_hash)
);

-- 오너먼트 모양 21종 (종류를 늘릴 때는 이 목록에 추가하고 파일 전체를 다시 실행)
alter table public.xmas_ornaments drop constraint if exists xmas_ornaments_kind_check;
alter table public.xmas_ornaments add constraint xmas_ornaments_kind_check check (kind in (
  'bauble','star','snowman','gingerbread','candycane',
  'stocking','bell','gift','reindeer','mitten',
  'snowflake','santahat','wreath','candle','heart',
  'bird','house','cocoa','tangerine','fishbread','sweetpotato'));

alter table public.xmas_trees     enable row level security;
alter table public.xmas_ornaments enable row level security;
alter table public.xmas_tree_owners enable row level security;
revoke all on public.xmas_trees, public.xmas_ornaments, public.xmas_tree_owners from anon, authenticated;

-- 예전 버전 함수 정리
drop function if exists public.xmas_create_tree(text, text, text);
drop function if exists public.xmas_create_tree(text, text, text, text);
drop function if exists public.xmas_get_tree(text);
drop function if exists public.xmas_hang_ornament(text, int, text, text, text);
drop function if exists public.xmas_hang_ornament(text, int, text, text, text, text);
drop function if exists public.xmas_read_letters(text, text);

-- 브라우저 ID 를 해시로 바꾸기 (외부에서는 부를 수 없음)
create or replace function public.xmas_browser_hash(p_browser text)
returns text language plpgsql immutable set search_path = '' as $$
begin
  if p_browser is null or char_length(p_browser) not between 32 and 100 then
    raise exception 'bad_browser';
  end if;
  return encode(extensions.digest(p_browser, 'sha256'), 'hex');
end $$;

-- "12월 25일에 열기"를 고른 편지가 주인에게 열리는 때 (한국 시간)
create or replace function public.xmas_open_at()
returns timestamptz language sql immutable set search_path = '' as $$
  select timestamptz '2026-12-25 00:00:00+09'
$$;

-- 1) 트리 만들기: 만든 브라우저를 주인으로 기억합니다
create or replace function public.xmas_create_tree(
  p_code text, p_style text, p_name text, p_password text, p_browser text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_tree uuid;
begin
  if p_code !~ '^[a-z0-9-]{4,20}$' or p_code in ('assets','index','favicon') then
    raise exception 'bad_code';
  end if;
  if p_password is null or char_length(p_password) not between 6 and 30 then
    raise exception 'bad_password';
  end if;
  begin
    insert into public.xmas_trees (code, style, name, password_hash)
    values (p_code, p_style, trim(p_name), extensions.crypt(p_password, extensions.gen_salt('bf')))
    returning id into v_tree;
  exception when unique_violation then
    raise exception 'code_taken';
  end;
  insert into public.xmas_tree_owners (tree_id, browser_hash)
  values (v_tree, public.xmas_browser_hash(p_browser));
end $$;

-- 2) 트리 보기: 편지 내용은 쓴 브라우저에게, 그리고 주인에게 담아 보냅니다.
--    쓴 사람이 봉해 둔 편지는 열리는 때가 지나야 주인에게 보입니다
create or replace function public.xmas_get_tree(p_code text, p_browser text)
returns json language plpgsql stable security definer set search_path = '' as $$
declare t public.xmas_trees; v_me text := public.xmas_browser_hash(p_browser); v_owner boolean;
begin
  select * into t from public.xmas_trees where code = p_code;
  if not found then raise exception 'not_found'; end if;
  v_owner := exists (select 1 from public.xmas_tree_owners w where w.tree_id = t.id and w.browser_hash = v_me);
  return json_build_object(
    'name', t.name,
    'style', t.style,
    'owner', v_owner,
    'openAt', public.xmas_open_at(),
    'ornaments', coalesce((
      select json_agg(json_build_object(
        'id', o.id, 'slot', o.slot, 'x', o.x, 'y', o.y, 'kind', o.kind, 'nickname', o.nickname,
        'mine', o.writer_hash is not distinct from v_me,
        'sealed', o.sealed and now() < public.xmas_open_at(),
        'letter', case when o.writer_hash = v_me or (v_owner and (not o.sealed or now() >= public.xmas_open_at())) then o.letter end) order by o.slot)
      from public.xmas_ornaments o where o.tree_id = t.id), '[]'::json));
end $$;

-- 3) 오너먼트 달기: 한 그루에 30개, 세 그루까지 90개. 고른 그루가 그 사이 찼으면 빈 그루에 답니다
--    다른 오너먼트와 절반 넘게 겹치는 자리면 가장 가까운 빈자리로 비켜 답니다 (src/lib/slots.js 의 freeSpot 과 같은 계산)
create or replace function public.xmas_hang_ornament(
  p_code text, p_page int, p_x real, p_y real, p_kind text, p_nickname text, p_letter text,
  p_sealed boolean, p_browser text)
returns json language plpgsql security definer set search_path = '' as $$
declare v_tree uuid; v_slot int; v_id uuid; v_x real := p_x; v_y real := p_y;
begin
  select id into v_tree from public.xmas_trees where code = p_code for update;
  if not found then raise exception 'not_found'; end if;

  select s into v_slot from generate_series(0, 89) s
  where not exists (select 1 from public.xmas_ornaments o where o.tree_id = v_tree and o.slot = s)
  order by (s / 30 = p_page) desc, s limit 1;
  if v_slot is null then raise exception 'tree_full'; end if;

  if exists (select 1 from public.xmas_ornaments o where o.tree_id = v_tree and o.slot / 30 = v_slot / 30
             and sqrt((o.x - p_x) ^ 2 + ((o.y - p_y) * 1.2436) ^ 2) < 7.9) then
    select c.x, c.y into v_x, v_y from (
      select gx as x, gy as y, sqrt((gx - p_x) ^ 2 + ((gy - p_y) * 1.2436) ^ 2) as away,
        (select min(sqrt((o.x - gx) ^ 2 + ((o.y - gy) * 1.2436) ^ 2)) from public.xmas_ornaments o
         where o.tree_id = v_tree and o.slot / 30 = v_slot / 30) as gap
      from generate_series(10, 90, 2) gx, generate_series(13, 81, 2) gy
      where abs(gx - 50) <= 4 + (gy - 13) / 69.0 * 37) c
    order by c.gap >= 8 desc, case when c.gap >= 8 then c.away else -c.gap end limit 1;
  end if;

  insert into public.xmas_ornaments (tree_id, slot, x, y, kind, nickname, letter, sealed, writer_hash)
  values (v_tree, v_slot, v_x, v_y, p_kind, trim(p_nickname), trim(p_letter),
    coalesce(p_sealed, false), public.xmas_browser_hash(p_browser))
  returning id into v_id;

  return json_build_object('id', v_id, 'slot', v_slot, 'x', v_x, 'y', v_y, 'kind', p_kind,
    'nickname', trim(p_nickname), 'mine', true,
    'sealed', coalesce(p_sealed, false) and now() < public.xmas_open_at(), 'letter', trim(p_letter));
end $$;

-- 4) 다른 기기에서 비밀번호로 주인 확인하기: 맞으면 그 브라우저도 주인으로 기억합니다 (10번 틀리면 10분 잠금)
create or replace function public.xmas_claim_tree(p_code text, p_password text, p_browser text)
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
  insert into public.xmas_tree_owners (tree_id, browser_hash)
  values (t.id, public.xmas_browser_hash(p_browser)) on conflict do nothing;
  return json_build_object('ok', true);
end $$;

revoke execute on function public.xmas_browser_hash(text), public.xmas_open_at() from public, anon, authenticated;
revoke execute on function
  public.xmas_create_tree(text, text, text, text, text), public.xmas_get_tree(text, text),
  public.xmas_hang_ornament(text, int, real, real, text, text, text, boolean, text), public.xmas_claim_tree(text, text, text)
from public;
grant execute on function
  public.xmas_create_tree(text, text, text, text, text), public.xmas_get_tree(text, text),
  public.xmas_hang_ornament(text, int, real, real, text, text, text, boolean, text), public.xmas_claim_tree(text, text, text)
to anon, authenticated;
