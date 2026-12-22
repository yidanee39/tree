import { useContext, useEffect, useRef, useState } from 'react'
import { linkOf } from '../lib/router.js'
import { drawPicture } from '../lib/picture.js'
import { PeriodContext, useDark } from '../lib/time.js'

// 트리 주인에게만 보이는 버튼: 이미지로 저장하기, 공유하기
export default function OwnerActions({ tree, code, page }) {
  const period = useContext(PeriodContext)
  const dark = useDark()
  const [picture, setPicture] = useState(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const dialog = useRef(null)
  const link = linkOf(code)
  const title = `${tree.name}의 트리`

  useEffect(() => {
    if (!picture) return
    dialog.current?.showModal()
    return () => URL.revokeObjectURL(picture)
  }, [picture])

  const save = async () => {
    setBusy(true)
    setNote('')
    try {
      const url = URL.createObjectURL(await drawPicture({ tree, code, page, period, dark }))
      setPicture(url)
      const a = document.createElement('a')
      a.href = url
      a.download = `${title}.png`
      a.click()
    } catch {
      setNote('이미지를 만들지 못했어요. 잠시 뒤에 다시 눌러 주세요.')
    }
    setBusy(false)
  }

  const share = async () => {
    setNote('')
    if (navigator.share) {
      try {
        return await navigator.share({ title, text: `${title}에 오너먼트를 달아 주세요!`, url: link })
      } catch (e) {
        if (e.name === 'AbortError') return // 공유 창을 그냥 닫은 경우
      }
    }
    try {
      await navigator.clipboard.writeText(link)
      setNote('링크를 복사했어요. 친구에게 붙여넣어 보내 주세요.')
    } catch {
      setNote('아래 주소를 길게 눌러 복사해 주세요.')
    }
  }

  return (
    <>
      <div className="row">
        <button className="btn quiet wide" onClick={save} disabled={busy}>{busy ? '그리는 중' : '이미지로 저장하기'}</button>
        <button className="btn" onClick={share}>공유하기</button>
      </div>
      <p role="status" className="note">{note}</p>
      <small className="address">{link}</small>
      {picture && (
        <dialog ref={dialog} className="picture" onClose={() => setPicture(null)} aria-label="저장할 이미지">
          <img src={picture} alt={title} />
          <p>저장되지 않았다면 이미지를 길게 눌러 저장하세요.</p>
          <button className="btn" onClick={() => dialog.current.close()}>닫기</button>
        </dialog>
      )}
    </>
  )
}
