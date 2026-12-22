import { art } from '../lib/art.js'
import Ornament, { ORNAMENTS } from './Ornament.jsx'
import { pageOf, placeOf } from '../lib/slots.js'
import { useDark } from '../lib/time.js'

const at = ([x, y]) => ({ left: x + '%', top: y + '%' })

export default function Tree({ ref, style = 'line', ornaments, page = 0, justHung, onOpen, onStar, draft, drag }) {
  const dark = useDark()
  return (
    <div className="tree" ref={ref}>
      <img className="tree-art" src={art(`tree-${style}${dark ? '-dark' : ''}`)} alt="" draggable="false" />

      {onStar && <button className="star" onClick={onStar} aria-label="크리스마스 장면 다시 보기" />}
      {ornaments.filter((o) => pageOf(o) === page).map((o) => {
        const Tag = onOpen ? 'button' : 'span'
        return (
          <Tag key={o.id}
            className={`hung${o.id === justHung ? ' is-new' : ''}`}
            style={{ ...at(placeOf(style, o)), '--sway': `${-(o.slot * 1.7) % 6}s` }}
            {...(onOpen && { onClick: () => onOpen(o), 'aria-label': `${o.nickname}님이 단 ${ORNAMENTS[o.kind]}` })}>
            <Ornament kind={o.kind} />
          </Tag>
        )
      })}

      {draft && (
        <button className={`hung is-draft${drag.held ? ' is-held' : ''}`} style={at([draft.x, draft.y])}
          onPointerDown={(e) => drag.start(e)} onKeyDown={drag.nudge}
          aria-label={`내 ${ORNAMENTS[draft.kind]}. 끌거나 화살표 키로 옮길 수 있어요`}>
          <Ornament kind={draft.kind} />
        </button>
      )}
    </div>
  )
}
