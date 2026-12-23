import { art } from '../lib/art.js'
import { TREES } from '../lib/slots.js'
import { useDark } from '../lib/time.js'

// 트리 세 가지 중 하나 고르기
export default function TreeStyles({ value, onChange }) {
  const dark = useDark()
  return (
    <div className="styles" role="radiogroup" aria-label="트리 모양">
      {Object.entries(TREES).map(([id, label]) => (
        <button key={id} type="button" role="radio" aria-checked={id === value} onClick={() => onChange(id)}>
          <img src={art(`tree-${id}${dark ? '-dark' : ''}`)} alt="" /><span>{label}</span>
        </button>
      ))}
    </div>
  )
}
