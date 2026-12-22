import { art } from '../lib/art.js'
import Ornament, { ORNAMENTS } from './Ornament.jsx'
import { SLOTS, PER_TREE } from '../lib/slots.js'

// 그림(tree.webp)에 그려진 전구 줄과 같은 곡선. 어두운 시간대에 불빛만 얹습니다.
const GARLANDS = [
  [[150, 150], [205, 186], [242, 214]],
  [[128, 232], [196, 288], [282, 304]],
  [[94, 306], [186, 390], [316, 386]],
]
const LIGHT = ['#ffd977', '#ff9d7d', '#cfe9e6', '#fff0c4']
const at = ([a, b, c], t) => [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k])

const place = (slot) => {
  const [x, y] = SLOTS[slot % PER_TREE]
  return { left: x / 4 + '%', top: y / 5.2 + '%', '--sway': `${-(slot * 1.7) % 6}s` }
}

export default function Tree({ ornaments, page = 0, activeId, justHung, onOpen, choosing, onChoose }) {
  const here = ornaments.filter((o) => Math.floor(o.slot / PER_TREE) === page)
  const taken = new Set(here.map((o) => o.slot))
  return (
    <div className="tree">
      <div className="tree-shadow" />
      <img className="tree-art" src={art('tree')} alt="" />
      <svg className="lights" viewBox="0 0 400 520" aria-hidden="true">
        <defs>
          {LIGHT.map((c, i) => (
            <radialGradient key={c} id={`light${i}`}>
              <stop offset="0" stopColor={c} stopOpacity=".95" /><stop offset=".3" stopColor={c} stopOpacity=".5" /><stop offset="1" stopColor={c} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        {GARLANDS.map((g, i) => Array.from({ length: 7 + i * 2 }, (_, k) => {
          const [x, y] = at(g, (k + 0.5) / (7 + i * 2))
          return <circle key={`${i}-${k}`} className="light" cx={x} cy={y + 3} r="13" fill={`url(#light${(k + i) % 4})`} style={{ '--d': `${(k % 4) * -0.9}s` }} />
        }))}
      </svg>

      {here.map((o) => {
        const label = `${o.nickname}님이 단 ${ORNAMENTS[o.kind]}`
        const cls = `hung${o.id === activeId ? ' is-active' : ''}${o.id === justHung ? ' is-new' : ''}`
        return onOpen && !choosing ? (
          <button key={o.id} className={cls} style={place(o.slot)} onClick={() => onOpen(o)} aria-label={label}>
            <Ornament kind={o.kind} />
          </button>
        ) : (
          <span key={o.id} className={cls} style={place(o.slot)}><Ornament kind={o.kind} /></span>
        )
      })}

      {choosing && SLOTS.map((_, i) => {
        const slot = page * PER_TREE + i
        if (taken.has(slot)) return null
        const picked = slot === choosing.slot
        return (
          <button key={slot} className={picked ? 'hung is-picked' : 'spot'} style={place(slot)}
            onClick={() => onChoose(slot)} aria-pressed={picked} aria-label={`빈자리 ${i + 1}`}>
            {picked ? <Ornament kind={choosing.kind} /> : <img src={art('spot')} alt="" />}
          </button>
        )
      })}
    </div>
  )
}
