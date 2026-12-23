import { art } from '../lib/art.js'
import { go } from '../lib/router.js'
import { TREES } from '../lib/slots.js'

// 오너먼트를 달고 난 친구에게, 이미 세워 둔 자기 트리로 가는 길을 보여 줍니다.
export default function MyTreeCard({ own }) {
  return (
    <button type="button" className="mycard" onClick={() => go(own.code)}>
      <span className="mycard-trees" aria-hidden="true">{Object.keys(TREES).map((id) => <img key={id} src={art(`tree-${id}`)} alt="" />)}</span>
      <span className="mycard-text">
        <b>내 트리 보러 가기</b>
        <small>{own.name}의 트리에 새 편지가 왔을까요?</small>
      </span>
    </button>
  )
}
