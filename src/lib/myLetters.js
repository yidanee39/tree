// 내가 쓴 편지는 이 브라우저에 남겨 두고, 비밀번호 없이 다시 볼 수 있게 합니다.
const KEY = 'tree-my-letters'
let mine = {}
try { mine = JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { /* 저장소를 못 쓰는 환경 */ }

export const myLetter = (id) => (Object.hasOwn(mine, id) ? mine[id] : undefined)
export function keepLetter(id, letter) {
  mine = { ...mine, [id]: letter }
  try { localStorage.setItem(KEY, JSON.stringify(mine)) } catch { /* 새로고침 전까지만 유지 */ }
}
