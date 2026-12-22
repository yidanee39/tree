import { useContext, useEffect, useRef, useState } from 'react'
import { linkOf } from '../lib/router.js'
import { useLock } from '../lib/lock.js'
import { drawPicture } from '../lib/picture.js'
import { PeriodContext, useDark } from '../lib/time.js'

// 아이폰은 [이미지 저장]이 사진 앱이 아니라 파일 앱에 저장돼서 길게 누르는 방법을 알려 줍니다.
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

// 트리 주인에게만 보이는 버튼: 이미지로 저장하기, 공유하기
export default function OwnerActions({ tree, code, page }) {
  const period = useContext(PeriodContext)
  const dark = useDark()
  const [picture, setPicture] = useState(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [sendError, setSendError] = useState('')
  const dialog = useRef(null)
  const once = useLock()
  const onceShare = useLock()
  const savedAt = useRef(0)
  const link = linkOf(code)
  const title = `${tree.name}의 트리`

  useEffect(() => {
    if (!picture) return
    dialog.current?.showModal()
    // 닫자마자 지우면 저장이 끊길 수 있어서 넉넉히 기다렸다가 지웁니다.
    return () => setTimeout(() => URL.revokeObjectURL(picture.url), 60_000)
  }, [picture])

  const save = async () => {
    setBusy(true)
    setNote('')
    setSendError('')
    try {
      const blob = await drawPicture({ tree, code, page, period, dark })
      const file = new File([blob], `${title}.png`, { type: 'image/png' })
      setPicture({ file, url: URL.createObjectURL(file) })
    } catch {
      setNote('이미지를 만들지 못했어요. 잠시 뒤에 다시 눌러 주세요.')
    }
    setBusy(false)
  }

  const canSend = Boolean(picture && navigator.canShare?.({ files: [picture.file] }))
  const send = async () => {
    try {
      await navigator.share({ files: [picture.file] })
    } catch (e) {
      if (e.name !== 'AbortError') setSendError('공유 창을 열지 못했어요. 이미지를 저장해서 보내 주세요.')
    }
  }

  const share = async () => {
    setNote('')
    if (navigator.share) {
      try {
        // 주소를 url 로 따로 넘기면 앱마다 줄바꿈을 다르게 붙여서, 글 안에 함께 넣습니다.
        return await navigator.share({ text: `🎄 ${title}에 놀러 오세요!\n오너먼트를 달고 편지도 남겨 주세요 💌\n${link}` })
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
        <button className="btn quiet wide" onClick={() => once(save)} disabled={busy}>{busy ? '그리는 중' : '이미지로 저장하기'}</button>
        <button className="btn" onClick={() => onceShare(share)}>공유하기</button>
      </div>
      <p role="status" className="note">{note}</p>
      <small className="address">{link}</small>
      {picture && (
        <dialog ref={dialog} className="picture" onClose={() => setPicture(null)} aria-label="저장할 이미지">
          <img src={picture.url} alt={title} />
          <p>{IS_IOS ? '사진 앱에 넣으려면 이미지를 길게 눌러 저장하세요.' : '저장이 안 되면 이미지를 길게 눌러 저장하세요.'}</p>
          {sendError && <p className="error" role="alert">{sendError}</p>}
          {/* 자동 다운로드는 막는 브라우저가 있어서, 사용자가 직접 누르는 진짜 링크로 둡니다. */}
          <a className="btn" href={picture.url} download={picture.file.name} onClick={(e) => {
            if (Date.now() - savedAt.current < 2000) return e.preventDefault() // 연타해도 한 장만
            savedAt.current = Date.now()
          }}>이미지 저장</a>
          <div className="links">
            {canSend && <button className="link" onClick={() => onceShare(send)}>카톡·인스타로 보내기</button>}
            <button className="link" onClick={() => dialog.current.close()}>닫기</button>
          </div>
        </dialog>
      )}
    </>
  )
}
