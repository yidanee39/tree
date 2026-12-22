import { art } from '../lib/art.js'
import Ornament, { ORNAMENTS } from './Ornament.jsx'
import { PER_TREE, slotsOf } from '../lib/slots.js'
import { useDark } from '../lib/time.js'


export default function Tree({ style = 'line', ornaments, page = 0, activeId, justHung, onOpen, choosing, onChoose }) {
  const dark = useDark()
  const slots = slotsOf(style)
  const place = (slot) => {
    const [x, y] = slots[slot % PER_TREE]
    return { left: x + '%', top: y + '%', '--sway': `${-(slot * 1.7) % 6}s` }
  }
  const here = ornaments.filter((o) => Math.floor(o.slot / PER_TREE) === page)
  const taken = new Set(here.map((o) => o.slot))
  return (
    <div className="tree">
      <img className="tree-art" src={art(`tree-${style}${dark ? '-dark' : ''}`)} alt="" />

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

      {choosing && slots.map((_, i) => {
        const slot = page * PER_TREE + i
        if (taken.has(slot)) return null
        const picked = slot === choosing.slot
        return (
          <button key={slot} className={picked ? 'hung is-picked' : 'spot'} style={place(slot)}
            onClick={() => onChoose(slot)} aria-pressed={picked} aria-label={`빈자리 ${i + 1}`}>
            {picked ? <Ornament kind={choosing.kind} /> : <img src={art(dark || style === 'fill' ? 'spot-dark' : 'spot')} alt="" />}
          </button>
        )
      })}
    </div>
  )
}
