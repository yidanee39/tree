-- 기간별 성적표 (한국 시간). SQL Editor 에 붙여넣고 실행하세요. 데이터를 바꾸지 않고, 편지 내용은 보지 않습니다.
with 기간 as (
  select
    timestamp '2026-12-22 00:00' at time zone 'Asia/Seoul' as 부터,  -- 이 시각부터
    timestamp '2026-12-26 00:00' at time zone 'Asia/Seoul' as 까지   -- 이 시각 전까지
), t as (
  select t.* from public.xmas_trees t, 기간 where t.created_at >= 부터 and t.created_at < 까지
), o as (
  select o.* from public.xmas_ornaments o, 기간 where o.created_at >= 부터 and o.created_at < 까지
), w as (
  select w.* from public.xmas_tree_owners w, 기간 where w.created_at >= 부터 and w.created_at < 까지
), r as (select tree_id, count(*) as n from o group by tree_id),
-- 친구 트리에 먼저 달아 본 뒤에 자기 트리를 만든 브라우저
came as (
  select count(distinct w.browser_hash) as n from w
  where exists (select 1 from public.xmas_ornaments x where x.writer_hash = w.browser_hash and x.created_at < w.created_at
    and not exists (select 1 from public.xmas_tree_owners y where y.tree_id = x.tree_id and y.browser_hash = w.browser_hash))
)
select 항목, 값 from (
  select 0 as i, '기간' as 항목, to_char(부터 at time zone 'Asia/Seoul', 'MM-DD HH24:MI') || ' ~ ' || to_char(까지 at time zone 'Asia/Seoul', 'MM-DD HH24:MI') as 값 from 기간
  union all select 1, '새 트리', count(*)::text || '그루' from t
  union all select 2, '새 편지', count(*)::text || '통' from o
  union all select 3, '참여한 사람(브라우저 수)', count(*)::text || '명' from (select browser_hash from w union select writer_hash from o where writer_hash is not null) p
  union all select 4, '새 트리 중 편지를 받은 트리', count(r.n)::text || '그루 (' || coalesce(round(100.0 * count(r.n) / nullif(count(*), 0)), 0) || '%)' from t left join r on r.tree_id = t.id
  union all select 5, '편지를 받은 트리의 평균', coalesce(round(avg(n), 1), 0)::text || '통' from r
  union all select 6, '편지를 가장 많이 받은 트리', coalesce(max(n), 0)::text || '통' from r
  union all select 7, '크리스마스에 열리는 편지', count(*) filter (where sealed)::text || '통 (' || coalesce(round(100.0 * count(*) filter (where sealed) / nullif(count(*), 0)), 0) || '%)' from o
  union all select 8, '친구 트리를 꾸미고 자기 트리도 만든 사람', n::text || '명' from came
  union all select 11, '트리 모양', coalesce(string_agg(이름 || ' ' || c, ', ' order by c desc), '-') from (select case style when 'line' then '한 줄' when 'fill' then '색칠' else '가지' end as 이름, count(*) as c from t group by style) s
  union all select 12, '인기 오너먼트 5', coalesce(string_agg(이름 || ' ' || c, ', ' order by c desc), '-') from (
    select k.이름, count(*) as c from o join (values
      ('bauble','구슬'),('star','별'),('snowman','눈사람'),('sweetpotato','군고구마'),('gingerbread','진저브레드'),('candycane','지팡이 사탕'),('stocking','양말'),
      ('bell','종'),('gift','선물 상자'),('reindeer','순록'),('fishbread','붕어빵'),('mitten','벙어리장갑'),('snowflake','눈송이'),('santahat','산타 모자'),
      ('wreath','리스'),('candle','촛불'),('tangerine','귤'),('heart','하트'),('bird','작은 새'),('house','작은 집'),('cocoa','핫초코')) k(kind, 이름) using (kind)
    group by k.이름 order by c desc limit 5) x
) r order by i;
