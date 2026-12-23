import { useCallback, useEffect, useState } from 'react'

// 12월 25일 하루 동안(한국 시간) 들어온 사람에게 트리에 불이 켜지는 장면을 한 번 보여 줍니다.
const START = Date.parse('2026-12-25T00:00:00+09:00') // schema.sql 의 xmas_open_at 과 같은 때
const END = START + 24 * 3600_000
// 자정에 바로 보여 줄 수 있게 하루 전부터 내 트리를 미리 받아 둡니다.
export const nearChristmas = () => Date.now() >= START - 24 * 3600_000 && Date.now() < END
// 24일 하루 동안 제목 아래에 한 줄로 알립니다.
export const isEve = () => Date.now() >= START - 24 * 3600_000 && Date.now() < START
export const EVE = '오늘 밤 12시에 트리에 불이 켜져요'
export const isChristmas = () => Date.now() >= START && Date.now() < END

const KEY = 'tree-christmas'
const seen = new Set()
try { JSON.parse(localStorage.getItem(KEY))?.forEach((k) => seen.add(k)) } catch { /* 이번 접속 동안만 기억 */ }
const remember = (who) => {
  seen.add(who)
  try { localStorage.setItem(KEY, JSON.stringify([...seen])) } catch { /* 이번 접속 동안만 기억 */ }
}

// 미리 보기: 주소 끝에 #christmas 를 붙이거나, 미리보기 모드에서 버튼을 누릅니다.
let preview = location.hash === '#christmas'
export const isPreview = preview
const PREVIEW = 'christmas-preview'
export const previewChristmas = () => dispatchEvent(new Event(PREVIEW))

// who: 한 번 봤는지 구분하는 이름. ready: 지금 보여 줘도 되는지(편지를 쓰는 중이면 기다립니다)
export function useChristmas(who, ready) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!ready) return
    const check = () => {
      if (!preview && (!isChristmas() || seen.has(who))) return
      if (!preview) remember(who)
      preview = false
      setShow(true)
    }
    check()
    const wait = START - Date.now()
    const t = wait > 0 && wait < 86400_000 * 20 ? setTimeout(check, wait + 200) : 0
    const open = () => setShow(true)
    document.addEventListener('visibilitychange', check)
    addEventListener(PREVIEW, open)
    return () => {
      clearTimeout(t)
      document.removeEventListener('visibilitychange', check)
      removeEventListener(PREVIEW, open)
    }
  }, [who, ready])
  return [show, useCallback(() => setShow(false), []), useCallback(() => setShow(true), [])]
}
