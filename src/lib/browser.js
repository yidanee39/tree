// 접속한 브라우저를 알아보는 고유 ID. 처음 접속할 때 한 번 만들어 localStorage 에 둡니다.
// 이 값을 아는 브라우저가 곧 "만든 사람" 또는 "쓴 사람"이라서, 화면에 보여 주거나 주소에 넣지 않습니다.
const KEY = 'tree-browser-id'
const create = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) => n.toString(16).padStart(2, '0')).join('')

let id
export function browserId() {
  if (id) return id
  try { id = localStorage.getItem(KEY) } catch { /* 저장소를 못 쓰는 환경 */ }
  if (!id) {
    id = create()
    try { localStorage.setItem(KEY, id) } catch { /* 새로고침 전까지만 유지 */ }
  }
  return id
}
