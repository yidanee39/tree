import { useState } from 'react'
import { linkOf } from '../lib/router.js'

export default function ShareLink({ code, className = 'btn' }) {
  const [state, setState] = useState('')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(linkOf(code))
      setState('복사했어요')
    } catch {
      setState('복사하지 못했어요. 주소를 길게 눌러 복사해 주세요')
    }
    setTimeout(() => setState(''), 2500)
  }
  return (
    <button type="button" className={className} onClick={copy} aria-live="polite">
      {state || '트리 링크 복사하기'}
    </button>
  )
}
