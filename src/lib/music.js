import { useSyncExternalStore } from 'react'

// 시간대마다 흐르는 오르골. 곡을 더하려면 tools/musicbox.py 로 mp3 를 만들고 여기에 적습니다.
const SILENT = { file: 'silent-night', title: '고요한 밤 거룩한 밤' }
const JOY = { file: 'joy-to-the-world', title: '기쁘다 구주 오셨네' }
const JINGLE = { file: 'jingle-bells', title: '징글벨' }
const TREE = { file: 'o-christmas-tree', title: '오 크리스마스 트리' }
const NOEL = { file: 'the-first-noel', title: '저 들 밖에 한밤중에' }
const BY_PERIOD = {
  '06': JOY, '08': JOY,
  '10': JINGLE, '12': JINGLE, '14': JINGLE,
  '16': TREE, '18': TREE,
  '20': NOEL, '22': NOEL,
  '00': SILENT, '02': SILENT, '04': SILENT,
}
export const songOf = (period) => BY_PERIOD[period] ?? null

// 웹 오디오(AudioContext) 대신 <audio> 를 씁니다. 아이폰 무음 모드나 앱 안의 브라우저에서도 소리가 나고,
// 한 번 눌러서 허락받은 <audio> 하나를 계속 써야 곡이 바뀔 때도 막히지 않습니다.
const files = import.meta.glob('../sound/*.mp3', { eager: true, import: 'default', query: '?url' })
let on = false // 들어올 때마다 무음으로 시작합니다
let song = null
let audio = null
const listeners = new Set()
const setOn = (next) => {
  on = next
  listeners.forEach((fn) => fn())
}

function play() {
  if (!song) return audio?.pause()
  if (!audio) {
    audio = new Audio()
    audio.loop = true
    audio.volume = 0.8
  }
  const src = files[`../sound/${song.file}.mp3`]
  if (audio.dataset.src !== src) {
    audio.dataset.src = src
    audio.src = src
  }
  // 막히면 버튼을 다시 꺼짐으로 돌려, 켜진 것처럼 보이지 않게 합니다.
  audio.play()?.catch((e) => { if (e.name !== 'AbortError') setOn(false) })
}

export function setSong(next) {
  song = next
  if (on) play()
}
export function toggleMusic() {
  setOn(!on)
  if (on) play()
  else audio?.pause()
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) audio?.pause()
  else if (on) play()
})

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
export const useMusicOn = () => useSyncExternalStore(subscribe, () => on)
