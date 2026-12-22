import Ornament, { ORNAMENTS } from './Ornament.jsx'
import { SLOTS, PER_TREE } from '../lib/slots.js'

// 가장자리가 물결 모양인 가지 한 층
function tier(top, bottom, half, scallops) {
  const step = (half * 2) / scallops
  let d = `M200 ${top}Q${200 + half * 0.42} ${top + (bottom - top) * 0.62} ${200 + half} ${bottom}`
  for (let i = 0; i < scallops; i++) d += `q${-step / 2} ${step * 0.5} ${-step} 0`
  return d + `Q${200 - half * 0.42} ${top + (bottom - top) * 0.62} 200 ${top}z`
}
const TIERS = [
  [300, 462, 172, 9, '#174f3e'],
  [210, 362, 142, 8, '#1c5f49'],
  [128, 264, 108, 6, '#227057'],
  [58, 172, 72, 4, '#2a8266'],
]
const GARLANDS = [
  [[150, 150], [205, 186], [242, 214]],
  [[118, 240], [200, 292], [276, 304]],
  [[80, 334], [190, 396], [308, 400]],
]
const BULB = ['#ffd977', '#ff9a8a', '#a8e6ff', '#fff3d1']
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
      <svg className="tree-art" viewBox="0 0 400 520" aria-hidden="true">
        <ellipse className="tree-shadow" cx="200" cy="508" rx="150" ry="10" />
        <path d="M182 455h36l5 52h-46z" fill="#70452c" /><path d="M203 455h15l5 52h-18z" fill="#583420" />
        {TIERS.map(([t, b, h, n, fill]) => (
          <g key={t}>
            <path d={tier(t, b, h, n)} fill={fill} />
            <path d={tier(t, b, h, n)} fill="#04231b" opacity=".16" clipPath="url(#half)" />
          </g>
        ))}
        <clipPath id="half"><path d="M200 0h200v520H200z" /></clipPath>
        {GARLANDS.map((g, i) => (
          <g key={i}>
            <path d={`M${g[0]}Q${g[1]} ${g[2]}`} fill="none" stroke="#0e3a2d" strokeWidth="1.800" />
            {Array.from({ length: 7 + i * 2 }, (_, k, n = 6 + i * 2) => {
              const [x, y] = at(g, (k + 0.5) / (n + 1))
              return <circle key={k} className="bulb" cx={x} cy={y + 3} r="3.600" fill={BULB[(k + i) % 4]} style={{ '--d': `${(k % 4) * -0.9}s` }} />
            })}
          </g>
        ))}
        <g className="topper">
          <path d="M200 18l10 21 23 3-17 16 4 23-20-11-20 11 4-23-17-16 23-3z" fill="#f7c950" stroke="#f7c950" strokeWidth="5" strokeLinejoin="round" />
          <path d="M200 18v34l10-13zM233 42l-33 10 16 6zM220 81l-20-29v18zM180 81l20-29-16 6zM167 42l33 10-10-13z" fill="#dc9f2c" />
        </g>
      </svg>

      {here.map((o) => {
        const label = `${o.nickname}님이 단 ${ORNAMENTS[o.kind]?.label}`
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
            {picked && <Ornament key={choosing.kind} kind={choosing.kind} />}
          </button>
        )
      })}
    </div>
  )
}
