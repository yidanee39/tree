// 이 브라우저에만 남기는 기록. 서버로 보내지 않습니다.
function box(key) {
  let data = {}
  try { data = JSON.parse(localStorage.getItem(key)) ?? {} } catch { /* 저장소를 못 쓰는 환경 */ }
  return {
    get: (id) => (Object.hasOwn(data, id) ? data[id] : undefined),
    set(id, value) {
      data = { ...data, [id]: value }
      try { localStorage.setItem(key, JSON.stringify(data)) } catch { /* 새로고침 전까지만 유지 */ }
    },
  }
}

// 내가 쓴 편지: 비밀번호 없이 다시 볼 수 있게 합니다.
export const myLetters = box('tree-my-letters')
// 내가 만든 트리: 주인 화면(저장, 공유 버튼)을 바로 보여 주는 표시일 뿐이고,
// 받은 편지는 여전히 비밀번호가 있어야 서버에서 내려옵니다.
export const myTrees = box('tree-my-trees')
