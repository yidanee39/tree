import { art } from '../lib/art.js'

export const ORNAMENTS = {
  bauble: '구슬',
  star: '별',
  snowman: '눈사람',
  gingerbread: '진저브레드',
  candycane: '지팡이 사탕',
  stocking: '양말',
  bell: '종',
  gift: '선물 상자',
  reindeer: '순록',
  mitten: '벙어리장갑',
}
export const KINDS = Object.keys(ORNAMENTS)

export default function Ornament({ kind }) {
  return <img src={art('o-' + (kind in ORNAMENTS ? kind : 'bauble'))} alt="" draggable="false" />
}
