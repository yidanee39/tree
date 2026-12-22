import ART from './slots.json' // tools/draw.py 가 만든, 트리마다 오너먼트를 매달 자리(%)

// 한 그루에 20개까지 달리고, 다 차면 다음 그루로 넘어갑니다. 모두 다섯 그루, 100개까지입니다.
export const PER_TREE = 20
export const MAX_ORNAMENTS = 100 // schema.sql 의 xmas_hang_ornament 와 같은 값
export const TREES = { line: '한 줄 트리', fill: '색칠 트리', branch: '가지 트리' }
export const slotsOf = (style) => (ART[style] ?? ART.line).slots
// 첫 화면에 보여 줄 장식 (시안과 같은 배치)
export const decorOf = (style) =>
  ART[style].decor.map((kind, slot) => ({ id: String(slot), kind, slot, nickname: '' }))

// 오너먼트가 걸린 자리 [x, y] (트리 그림 안에서 %). 끌어다 놓기 전에 단 것은 정해진 자리를 씁니다.
export const placeOf = (style, o) => (o.x == null ? slotsOf(style)[o.slot % PER_TREE] : [o.x, o.y])
export const pageOf = (o) => Math.floor(o.slot / PER_TREE)
const on = (ornaments, page) => ornaments.filter((o) => pageOf(o) === page)
export const isFull = (ornaments, page) => on(ornaments, page).length >= PER_TREE

// 오너먼트를 달 수 있는 첫 번째 그루. 다섯 그루가 다 찼으면 null
export function openPage(ornaments) {
  for (let p = 0; p < MAX_ORNAMENTS / PER_TREE; p++) if (!isFull(ornaments, p)) return p
  return null
}

// 트리 밖에 놓으면 가장 가까운 가지로 옮깁니다.
export function settle({ x, y }) {
  const top = Math.min(82, Math.max(13, y))
  const half = 4 + ((top - 13) / 69) * 37
  return { x: round(Math.min(50 + half, Math.max(50 - half, x))), y: round(top) }
}
const round = (n) => Math.round(n * 10) / 10

// 다른 오너먼트에서 가장 먼, 비어 보이는 자리
export function roomiest(style, ornaments, page) {
  const used = on(ornaments, page).map((o) => placeOf(style, o))
  const gap = ([x, y]) => Math.min(...used.map(([a, b]) => Math.hypot(x - a, (y - b) * 1.25)), 999)
  const [x, y] = slotsOf(style).reduce((best, s) => (gap(s) > gap(best) ? s : best))
  return { x, y }
}
