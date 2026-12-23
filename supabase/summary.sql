-- 지금까지의 성적표 (한국 시간). SQL Editor 에 붙여넣고 실행하세요. 데이터를 바꾸지 않고, 편지 내용은 보지 않습니다.
with t as (
  select t.*, (t.created_at at time zone 'Asia/Seoul')::date as day,
    (select count(*) from public.xmas_ornaments o where o.tree_id = t.id) as n
  from public.xmas_trees t
), o as (
  select o.*, (o.created_at at time zone 'Asia/Seoul')::date as day from public.xmas_ornaments o
), today as (select (now() at time zone 'Asia/Seoul')::date as d),
-- 친구 트리에 먼저 달아 본 뒤에 자기 트리를 만든 브라우저
came as (
  select count(distinct w.browser_hash) as n from public.xmas_tree_owners w
  where exists (select 1 from public.xmas_ornaments x where x.writer_hash = w.browser_hash and x.created_at < w.created_at
    and not exists (select 1 from public.xmas_tree_owners y where y.tree_id = x.tree_id and y.browser_hash = w.browser_hash))
)
select 항목, 값 from (
  select 1 as i, '전체 트리' as 항목, count(*)::text || '그루' as 값 from t
  union all select 2, '전체 편지', count(*)::text || '통' from o
  union all select 3, '오늘 새 트리', count(*)::text || '그루' from t, today where day = d
  union all select 4, '오늘 새 편지', count(*)::text || '통' from o, today where day = d
  union all select 5, '참여한 사람(브라우저 수)', count(*)::text || '명' from (select browser_hash from public.xmas_tree_owners union select writer_hash from o where writer_hash is not null) p
  union all select 6, '편지를 한 통이라도 받은 트리', count(*) filter (where n > 0)::text || '그루 (' || coalesce(round(100.0 * count(*) filter (where n > 0) / nullif(count(*), 0)), 0) || '%)' from t
  union all select 7, '편지를 받은 트리의 평균', coalesce(round(avg(n), 1), 0)::text || '통' from t where n > 0
  union all select 8, '편지를 가장 많이 받은 트리', coalesce(max(n), 0)::text || '통' from t
  union all select 9, '크리스마스에 열리는 편지', count(*) filter (where sealed)::text || '통 (' || coalesce(round(100.0 * count(*) filter (where sealed) / nullif(count(*), 0)), 0) || '%)' from o
  union all select 10, '친구 트리를 꾸미고 자기 트리도 만든 사람', n::text || '명' from came
  union all select 11, '트리 모양', coalesce(string_agg(이름 || ' ' || c, ', ' order by c desc), '-') from (select case style when 'line' then '한 줄' when 'fill' then '색칠' else '가지' end as 이름, count(*) as c from t group by style) s
  union all select 12, '인기 오너먼트 5', coalesce(string_agg(이름 || ' ' || c, ', ' order by c desc), '-') from (
    select k.이름, count(*) as c from o join (values
      ('bauble','구슬'),('star','별'),('snowman','눈사람'),('sweetpotato','군고구마'),('gingerbread','진저브레드'),('candycane','지팡이 사탕'),('stocking','양말'),
      ('bell','종'),('gift','선물 상자'),('reindeer','순록'),('fishbread','붕어빵'),('mitten','벙어리장갑'),('snowflake','눈송이'),('santahat','산타 모자'),
      ('wreath','리스'),('candle','촛불'),('tangerine','귤'),('heart','하트'),('bird','작은 새'),('house','작은 집'),('cocoa','핫초코')) k(kind, 이름) using (kind)
    group by k.이름 order by c desc limit 5) x
) r order by i;
