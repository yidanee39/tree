import { useEffect, useRef } from 'react'
import Ornament, { ORNAMENTS } from './Ornament.jsx'

// 오너먼트를 누르면 그 오너먼트에 매달린 편지가 펼쳐집니다.
export default function LetterModal({ ornament: o, to, owner, onMove, onClose }) {
  const dialog = useRef(null)
  useEffect(() => {
    dialog.current.showModal()
    dialog.current.focus() // 버튼에 선택 테두리가 생기지 않게 편지 자체에 초점을 둡니다
  }, [])
  const close = () => dialog.current.close()

  return (
    <dialog ref={dialog} tabIndex={-1} className="letter" onClose={onClose} onClick={(e) => e.target === dialog.current && close()} aria-labelledby="letter-from">
      <div className="letter-body" key={o.id}>
        <div className="letter-ornament"><Ornament kind={o.kind} /></div>
        <article className="sheet">
          <h2 id="letter-from">{o.nickname}님의 {ORNAMENTS[o.kind]}</h2>
          {o.letter
            ? <p className="hand" tabIndex={0}>{o.letter}</p>
            : <p className="closed">{owner && o.sealed ? '크리스마스가 되면 열리는 편지예요.' : `편지는 ${to}님과 쓴 사람만 읽을 수 있어요.`}</p>}
          {o.mine && <small>내가 쓴 편지예요.{o.sealed && ` ${to}님에게는 크리스마스에 열려요.`}</small>}
        </article>
      </div>
      <div className="row">
        {onMove && <button className="btn quiet" onClick={() => onMove(-1)}>이전</button>}
        <button className="btn" onClick={close}>닫기</button>
        {onMove && <button className="btn quiet" onClick={() => onMove(1)}>다음</button>}
      </div>
    </dialog>
  )
}
