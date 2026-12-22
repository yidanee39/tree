import { useEffect, useRef, useState } from 'react'
import { settle } from './slots.js'

// 오너먼트를 목록에서 트리로 끌어오거나, 트리에 단 것을 다시 잡아 옮깁니다.
export function useDrag({ treeRef, draft, put, setDraft }) {
  const [held, setHeld] = useState(false)
  const stop = useRef(null)
  const moved = useRef(false)
  useEffect(() => () => stop.current?.(), [])

  const start = (e, kind) => {
    if (e.button !== 0 || stop.current) return
    const fromTree = !kind
    const touch = e.pointerType !== 'mouse'
    const { pointerId, clientX: sx, clientY: sy } = e
    const at = (ev) => {
      const r = treeRef.current.getBoundingClientRect()
      return { x: ((ev.clientX - r.left) / r.width) * 100, y: ((ev.clientY - r.top) / r.height) * 100 }
    }
    const from = at(e)
    // 목록에서 끌 때는 오너먼트 가운데를 잡고, 손가락이면 가려지지 않게 조금 위에 띄웁니다.
    const grab = fromTree ? { x: draft.x - from.x, y: draft.y - from.y } : { x: 0, y: touch ? -13 : -6 }
    const base = fromTree ? draft : { kind }
    let on = false
    let spot = null
    moved.current = false
    if (fromTree) { on = true; setHeld(true); spot = draft }

    const move = (ev) => {
      if (ev.pointerId !== pointerId) return
      const dx = ev.clientX - sx, dy = ev.clientY - sy
      if (!on) {
        if (Math.hypot(dx, dy) < 8) return
        if (touch && Math.abs(dx) > Math.abs(dy)) return end() // 옆으로 밀면 목록 넘기기
        on = true
        setHeld(true)
      }
      moved.current = true
      const p = at(ev)
      spot = { ...base, x: p.x + grab.x, y: p.y + grab.y }
      setDraft(spot)
    }
    const end = () => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', cancel)
      stop.current = null
      setHeld(false)
    }
    const up = (ev) => {
      if (ev.pointerId !== pointerId) return
      end()
      if (!on || !spot) return
      if (!fromTree && spot.y > 100) return setDraft(draft) // 트리까지 못 가고 놓으면 없던 일로
      setDraft(draft)
      put({ ...base, ...settle(spot) })
    }
    const cancel = (ev) => {
      if (ev.pointerId !== pointerId) return
      end()
      if (on) setDraft(draft)
    }
    stop.current = end
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', cancel)
  }

  // 키보드로도 옮길 수 있게: 화살표 키
  const nudge = (e) => {
    const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]
    if (!d) return
    e.preventDefault()
    setDraft({ ...draft, ...settle({ x: draft.x + d[0], y: draft.y + d[1] }) })
  }

  return { held, start, nudge, moved }
}

// 트리를 옆으로 밀어 다음 그루로 넘기기
export function useSwipe(onSwipe) {
  const from = useRef(null)
  const swiped = useRef(false)
  return {
    onPointerDown: (e) => {
      swiped.current = false
      from.current = e.isPrimary && !e.target.closest('.is-draft, .pager') ? { x: e.clientX, y: e.clientY } : null
    },
    onPointerUp: (e) => {
      if (!from.current) return
      const dx = e.clientX - from.current.x, dy = e.clientY - from.current.y
      from.current = null
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return
      swiped.current = true
      onSwipe(dx < 0 ? 1 : -1)
    },
    onPointerCancel: () => { from.current = null },
    onClickCapture: (e) => {
      if (swiped.current) { e.stopPropagation(); swiped.current = false } // 밀다가 오너먼트가 눌리지 않게
    },
  }
}
