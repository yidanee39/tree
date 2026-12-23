import { useEffect, useRef, useState } from 'react'
import CrayonText from './CrayonText.jsx'
import Ornament from './Ornament.jsx'
import { Snowfall } from './Scene.jsx'
import { art } from '../lib/art.js'
import { showable } from '../lib/glyph.js'
import { pageOf, placeOf, slotsOf } from '../lib/slots.js'
import { PeriodContext } from '../lib/time.js'

const LENGTH = 5400 // 불이 다 켜지고 버튼이 나올 때까지(ms)
// 폭죽 [그림, 가로 %, 세로 %, 너비 %, 터지는 때(초)]: 하늘 양옆에서 번갈아 되풀이해서 터집니다
const BURSTS = [[1, 10, 30, 46, 3], [2, 90, 22, 42, 5.2], [0, 84, 62, 34, 7.4], [1, 14, 68, 30, 9.6]]
const wait = (y) => ({ '--wait': `${(0.9 + (y / 85) * 1.6).toFixed(2)}s` }) // 위에서부터 켜집니다
const at = ([x, y]) => ({ left: x + '%', top: y + '%' })

// 주인에게 보여 줄 이름과 한마디. 이 기기가 못 그리는 이모지는 빼고, 이름이 비면 부르지 않습니다.
export function ownerScene(tree, count) {
  const name = showable(tree.name)
  const who = name && `${name}님`
  return {
    name,
    line: count ? `${who && `${who}에게 온 `}편지 ${count}통이 모두 열렸어요.` : `${who ? `${who}의` : '내'} 트리에 불이 켜졌어요.`,
    button: count ? '편지 읽기' : '내 트리 보기',
  }
}

// 불 꺼진 트리에 별부터 차례로 불이 켜지고, 크레용으로 "메리 크리스마스"를 씁니다.
export default function Christmas({ name, style, ornaments, page = 0, line, button, onGo, also, onAlso, onClose }) {
  const dialog = useRef(null)
  const started = useRef(0)
  const [skip, setSkip] = useState(false)
  useEffect(() => {
    started.current = Date.now()
    dialog.current.showModal()
    dialog.current.focus()
  }, [])

  // 켜지는 동안 누르면 끝 장면으로, 다 켜진 뒤에 누르면 닫힙니다.
  const tap = (e) => {
    if (!skip && Date.now() - started.current < LENGTH) return setSkip(true)
    const pressed = e.target.closest('button')
    dialog.current.close()
    if (pressed) (pressed.dataset.also ? onAlso : onGo)?.()
  }

  return (
    <PeriodContext.Provider value="22">
      <dialog ref={dialog} tabIndex={-1} className={skip ? 'xmas is-skipped' : 'xmas'} aria-labelledby="xmas-title" onClick={tap} onClose={onClose}>
        <div className="xmas-sky" style={{ backgroundImage: `url(${art('stars')})` }} />
        <Snowfall />
        <h2 id="xmas-title" aria-label={name ? `${name}님, 메리 크리스마스` : '메리 크리스마스'}>
          {name && <CrayonText className="xmas-name" text={`${name}님,`} style={{ '--wait': '2.6s', '--write': '.6s' }} />}
          <img src={art('merry-1')} alt="" style={{ '--wait': '3s', '--write': '.7s' }} />
          <img src={art('merry-2')} alt="" style={{ '--wait': '3.6s', '--write': '1.2s' }} />
        </h2>
        <div className="xmas-stage" aria-hidden="true">
          {BURSTS.map(([n, x, y, w, t]) => (
            <img key={t} className="burst" src={art(`burst-${n}`)} alt="" style={{ left: x + '%', top: y + '%', width: `min(${w}cqw, ${w * 8}px)`, '--wait': t + 's' }} />
          ))}
          <div className="tree">
            <img className="tree-art" src={art(`tree-${style}-dark`)} alt="" />
            <img className="boom" src={art('burst-0')} alt="" />
            <img className="rays" src={art('rays')} alt="" />
            {slotsOf(style).map(([x, y], i) => <i key={i} className="light" style={{ backgroundImage: `url(${art(`light-${i % 3}`)}), radial-gradient(closest-side, #fbdc8c8c, #fbdc8c00)`, ...at([x, y - 1.5]), ...wait(y) }} />)}
            {ornaments.filter((o) => pageOf(o) === page).map((o) => {
              const p = placeOf(style, o)
              return <span key={o.id} className={o.mine && onAlso ? 'hung is-mine' : 'hung'} style={{ ...at(p), ...wait(p[1]), '--sway': `${-(o.slot * 1.7) % 6}s` }}><Ornament kind={o.kind} /></span>
            })}
          </div>
        </div>
        <div className="xmas-ground" style={{ backgroundImage: `url(${art('snow-22')})` }}>
          <div className="xmas-end">
            <p>{line}</p>
            <button className="btn">{button}</button>
            {also && <button className="link" data-also>{also}</button>}
          </div>
        </div>
      </dialog>
    </PeriodContext.Provider>
  )
}
