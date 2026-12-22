import { art } from '../lib/art.js'
import { useDark } from '../lib/time.js'

export const ORNAMENTS = {
  fishbread: '붕어빵',
  tangerine: '귤',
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
  snowflake: '눈송이',
  santahat: '산타 모자',
  wreath: '리스',
  candle: '촛불',
  heart: '하트',
  bird: '작은 새',
  house: '작은 집',
  cocoa: '핫초코',
}
export const KINDS = Object.keys(ORNAMENTS)

export default function Ornament({ kind }) {
  const dark = useDark()
  return <img src={art(`o-${kind in ORNAMENTS ? kind : 'bauble'}${dark ? '-dark' : ''}`)} alt="" draggable="false" />
}
