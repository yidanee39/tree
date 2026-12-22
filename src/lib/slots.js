import ART from './slots.json' // tools/draw.py 가 만든, 트리마다 오너먼트를 매달 자리(%)

// 한 그루에 20개까지 달리고, 다 차면 다음 그루로 넘어갑니다. 모두 다섯 그루, 100개까지입니다.
export const PER_TREE = 20
export const MAX_ORNAMENTS = 100 // schema.sql 의 xmas_hang_ornament 와 같은 값
export const TREES = { line: '한 줄 트리', fill: '색칠 트리', branch: '가지 트리' }
export const slotsOf = (style) => (ART[style] ?? ART.line).slots
// 첫 화면에 보여 줄 장식 (시안과 같은 배치)
export const decorOf = (style) =>
  ART[style].decor.map((kind, slot) => ({ id: String(slot), kind, slot, nickname: '' }))

// 앞쪽 빈자리. 다 찼으면 null
export function firstFree(taken) {
  for (let s = 0; s < MAX_ORNAMENTS; s++) if (!taken.has(s)) return s
  return null
}
