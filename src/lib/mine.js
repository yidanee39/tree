// 이 브라우저가 주인인 트리들의 코드. 링크를 잃어버려도 첫 화면에서 다시 찾아갈 수 있게 기억합니다.
// 주인인지 판단하는 데는 쓰지 않습니다. 그건 서버가 브라우저 ID 로 확인합니다.
const KEY = 'tree-mine'

export function myTrees() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(list) ? list.filter((t) => t?.code && t?.name) : []
  } catch { return [] }
}
const save = (list) => {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 20))) } catch { /* 저장소를 못 쓰는 환경 */ }
}
export const remember = (code, name) => save([{ code, name }, ...myTrees().filter((t) => t.code !== code)])
export const forget = (code) => save(myTrees().filter((t) => t.code !== code))
