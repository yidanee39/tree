import ART from './slots.json' // tools/draw.py 가 만든, 트리마다 오너먼트를 매달 자리(%)

// 한 그루에 30개까지 달리고, 다 차면 다음 그루로 넘어갑니다. 모두 세 그루, 90개까지입니다.
// 아래 세 값은 schema.sql 의 xmas_hang_ornament 와 같아야 합니다.
export const PER_TREE = 30
export const MAX_ORNAMENTS = 90
const GAP = 8 // 오너먼트 사이 최소 거리(트리 너비의 %). 이만큼 떨어지면 어떤 모양끼리도 절반 넘게 가려지지 않습니다
export const TREES = { line: '한 줄 트리', fill: '색칠 트리', branch: '가지 트리' }
export const slotsOf = (style) => (ART[style] ?? ART.line).slots
// 첫 화면에 보여 줄 장식 (시안과 같은 배치)
export const decorOf = (style) =>
  ART[style].decor.map((kind, slot) => ({ id: String(slot), kind, slot, nickname: '' }))

// 오너먼트가 걸린 자리 [x, y] (트리 그림 안에서 %). 끌어다 놓기 전에 단 것은 정해진 자리를 씁니다.
export const placeOf = (style, o) => (o.x == null ? slotsOf(style)[o.slot % slotsOf(style).length] : [o.x, o.y])
export const pageOf = (o) => Math.floor(o.slot / PER_TREE)
const on = (ornaments, page) => ornaments.filter((o) => pageOf(o) === page)
export const isFull = (ornaments, page) => on(ornaments, page).length >= PER_TREE

// 오너먼트를 달 수 있는 첫 번째 그루. 세 그루가 다 찼으면 null
export function openPage(ornaments) {
  for (let p = 0; p < MAX_ORNAMENTS / PER_TREE; p++) if (!isFull(ornaments, p)) return p
  return null
}

// 트리 밖에 놓으면 가장 가까운 가지로 옮깁니다.
const halfAt = (y) => 4 + ((y - 13) / 69) * 37 // 그 높이에서 트리 너비의 절반
export function settle({ x, y }) {
  const top = Math.min(82, Math.max(13, y))
  const half = halfAt(top)
  return { x: round(Math.min(50 + half, Math.max(50 - half, x))), y: round(top) }
}
const round = (n) => Math.round(n * 10) / 10

// 트리 안쪽을 촘촘히 나눈 자리들
const GRID = []
for (let y = 13; y <= 81; y += 2) for (let x = 10; x <= 90; x += 2) if (Math.abs(x - 50) <= halfAt(y)) GRID.push([x, y])

const far = ([x, y], [a, b]) => Math.hypot(x - a, (y - b) * 1.2436) // 트리 그림이 780 x 970 이라 세로 1% 가 더 깁니다
const gapOf = (style, ornaments, page) => {
  const used = on(ornaments, page).map((o) => placeOf(style, o))
  return (p) => Math.min(...used.map((u) => far(p, u)), 999)
}
const best = (list, score) => list.reduce((a, b) => (score(b) > score(a) ? b : a))

// 놓은 자리가 다른 오너먼트와 많이 겹치면, 겹치지 않는 가장 가까운 자리로 비켜 줍니다.
export function freeSpot(style, ornaments, page, { x, y }) {
  const gap = gapOf(style, ornaments, page)
  if (gap([x, y]) >= GAP) return { x, y }
  const free = GRID.filter((p) => gap(p) >= GAP)
  const [a, b] = free.length ? best(free, (p) => -far(p, [x, y])) : best(GRID, gap)
  return { x: a, y: b }
}

// 다른 오너먼트에서 가장 먼, 비어 보이는 자리
export function roomiest(style, ornaments, page) {
  const gap = gapOf(style, ornaments, page)
  let spot = best(slotsOf(style), gap)
  if (gap(spot) < GAP) spot = best(GRID, gap)
  return { x: spot[0], y: spot[1] }
}
