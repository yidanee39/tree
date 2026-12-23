import { useEffect, useState } from 'react'

// 화면은 두 개뿐입니다: "/tree/" (첫 화면), "/tree/?코드" (트리).
// GitHub Pages 는 없는 경로를 404 로 응답해서, 코드를 ? 뒤에 붙입니다.
// VITE_ROUTER=memory 는 주소를 바꿀 수 없는 미리보기 환경용입니다.
const memory = import.meta.env.VITE_ROUTER === 'memory'
let current = ''
const listeners = new Set()

const base = import.meta.env.BASE_URL
const fromUrl = () => {
  const first = location.search.slice(1).split('&')[0]
  return /^[a-z0-9-]+$/i.test(first) ? first.toLowerCase() : ''
}
const read = () => (memory ? current : fromUrl())
const path = (code) => base + (code ? '?' + code : '')

// 친구 트리에서 고른 모양(style)과 방금 쓴 닉네임(name)을 첫 화면이 이어받습니다.
// 모양까지 골랐으면 바로 이름 적는 칸으로 갑니다.
let carried = {}
export const carriedOver = () => carried

export function go(code, { style, name } = {}) {
  carried = { style, name }
  if (memory) current = code
  else history.pushState(null, '', path(code))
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

export const linkOf = (code) => (memory ? 'https://yidanee39.github.io/tree/?' + code : location.origin + path(code))
