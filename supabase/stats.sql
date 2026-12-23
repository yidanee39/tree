-- 트리와 편지가 언제 얼마나 늘었는지 보기 (한국 시간). SQL Editor 에 붙여넣고 실행하세요. 데이터를 바꾸지 않습니다.
-- 만든 시각이 모두 저장되어 있어서 나중에 실행해도 지난 기록이 그대로 나옵니다.
-- 누적은 고른 기간 안에서 센 수입니다. 시간별로 보려면 아래 'day' 를 'hour' 로 바꾸세요.
with 기간 as (
  select
    timestamp '2026-12-22 00:00' at time zone 'Asia/Seoul' as 부터,  -- 이 시각부터
    timestamp '2026-12-26 00:00' at time zone 'Asia/Seoul' as 까지   -- 이 시각 전까지
), 기록 as (
  select date_trunc('day', created_at at time zone 'Asia/Seoul') as 언제, 1 as 트리, 0 as 편지 from public.xmas_trees, 기간 where created_at >= 부터 and created_at < 까지
  union all
  select date_trunc('day', created_at at time zone 'Asia/Seoul'), 0, 1 from public.xmas_ornaments, 기간 where created_at >= 부터 and created_at < 까지
)
select
  to_char(언제, 'MM-DD HH24:MI') as 언제,
  sum(트리) as 새_트리,
  sum(편지) as 새_편지,
  sum(sum(트리)) over (order by 기록.언제) as 누적_트리,
  sum(sum(편지)) over (order by 기록.언제) as 누적_편지
from 기록 group by 기록.언제 order by 기록.언제 desc;
