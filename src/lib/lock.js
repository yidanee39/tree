import { useRef } from 'react'

// 연타 막기: 앞에 누른 일이 끝날 때까지(그리고 ms 만큼 더) 다음 누름을 무시합니다.
// 버튼의 disabled 는 화면이 다시 그려진 뒤에야 걸리므로, 그 사이의 빈틈을 막습니다.
export function useLock(ms = 0) {
  const locked = useRef(false)
  return async (work) => {
    if (locked.current) return
    locked.current = true
    try {
      return await work()
    } finally {
      setTimeout(() => { locked.current = false }, ms)
    }
  }
}
