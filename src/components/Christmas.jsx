import { useEffect, useRef, useState } from 'react'
import Ornament from './Ornament.jsx'
import { Snowfall } from './Scene.jsx'
import { art } from '../lib/art.js'
import { pageOf, placeOf, slotsOf } from '../lib/slots.js'
import { PeriodContext } from '../lib/time.js'

const LENGTH = 4600 // 불이 다 켜지고 버튼이 나올 때까지(ms)
const WORDS = [['merry-1', 2, 2.5], ['merry-2', 5, 2.95]] // 그림, 글자 수, 쓰기 시작하는 때(초)
const wait = (y) => ({ '--wait': `${(0.9 + (y / 85) * 1.6).toFixed(2)}s` }) // 위에서부터 켜집니다
const at = ([x, y]) => ({ left: x + '%', top: y + '%' })

// 불 꺼진 트리에 별부터 차례로 불이 켜지고, 크레용으로 "메리 크리스마스"를 씁니다.
export default function Christmas({ style, ornaments, line, button, onGo, onClose }) {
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
    if (e.target.closest('button')) onGo?.()
    dialog.current.close()
  }

  return (
    <PeriodContext.Provider value="22">
      <dialog ref={dialog} tabIndex={-1} className={skip ? 'xmas is-skipped' : 'xmas'} aria-labelledby="xmas-title" onClick={tap} onClose={onClose}>
        <div className="xmas-sky" style={{ backgroundImage: `url(${art('stars')})` }} />
        <Snowfall />
        <h2 id="xmas-title" aria-label="메리 크리스마스">
          {WORDS.map(([name, n, from]) => (
            <span key={name} className="merry" aria-hidden="true">
              {Array.from({ length: n }, (_, i) => (
                <i key={i} style={{ backgroundImage: `url(${art(name)})`, backgroundSize: `${n * 100}% 100%`, backgroundPosition: `${(i / (n - 1)) * 100}% 0`, '--wait': `${from + i * 0.2}s` }} />
              ))}
            </span>
          ))}
        </h2>
        <div className="xmas-stage" aria-hidden="true">
          <div className="tree">
            <img className="tree-art" src={art(`tree-${style}-dark`)} alt="" />
            <img className="rays" src={art('rays')} alt="" />
            {slotsOf(style).map(([x, y], i) => <i key={i} className="light" style={{ backgroundImage: `url(${art(`light-${i % 3}`)}), radial-gradient(closest-side, #fbdc8c8c, #fbdc8c00)`, ...at([x, y - 1.5]), ...wait(y) }} />)}
            {ornaments.filter((o) => pageOf(o) === 0).map((o) => {
              const p = placeOf(style, o)
              return <span key={o.id} className="hung" style={{ ...at(p), ...wait(p[1]), '--sway': `${-(o.slot * 1.7) % 6}s` }}><Ornament kind={o.kind} /></span>
            })}
          </div>
        </div>
        <div className="xmas-ground" style={{ backgroundImage: `url(${art('snow-22')})` }}>
          <div className="xmas-end">
            <p>{line}</p>
            <button className="btn">{button}</button>
          </div>
        </div>
      </dialog>
    </PeriodContext.Provider>
  )
}
