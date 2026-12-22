import { useEffect, useState } from 'react'

// 화면은 두 개뿐입니다: "/" (첫 화면), "/코드" (트리).
// VITE_ROUTER=memory 는 주소를 바꿀 수 없는 미리보기 환경용입니다.
const memory = import.meta.env.VITE_ROUTER === 'memory'
let current = ''
const listeners = new Set()

const read = () =>
  memory ? current : decodeURIComponent(location.pathname.replace(/^\/|\/$/g, '')).toLowerCase()

export function go(code) {
  if (memory) current = code
  else history.pushState(null, '', '/' + code)
  listeners.forEach((fn) => fn())
}

export function useCode() {
  const [code, setCode] = useState(read)
  useEffect(() => {
    const update = () => setCode(read())
    listeners.add(update)
    addEventListener('popstate', update)
    return () => {
      listeners.delete(update)
      removeEventListener('popstate', update)
    }
  }, [])
  return code
}

export const linkOf = (code) => (memory ? 'https://내사이트.com/' : location.origin + '/') + code
