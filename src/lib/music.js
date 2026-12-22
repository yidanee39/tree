import { useSyncExternalStore } from 'react'

// 시간대마다 흐르는 오르골. 곡을 더하려면 tools/musicbox.py 로 mp3 를 만들고 여기에 적습니다.
// seconds 는 스크립트가 알려 주는 반복 길이입니다.
const SILENT = { file: 'silent-night', title: '고요한 밤 거룩한 밤', seconds: 49.0909 }
const JOY = { file: 'joy-to-the-world', title: '기쁘다 구주 오셨네', seconds: 46.5306 }
const JINGLE = { file: 'jingle-bells', title: '징글벨', seconds: 47.4074 }
const TREE = { file: 'o-christmas-tree', title: '오 크리스마스 트리', seconds: 42.3529 }
const NOEL = { file: 'the-first-noel', title: '저 들 밖에 한밤중에', seconds: 45 }
const BY_PERIOD = {
  '06': JOY, '08': JOY,
  '10': JINGLE, '12': JINGLE, '14': JINGLE,
  '16': TREE, '18': TREE,
  '20': NOEL, '22': NOEL,
  '00': SILENT, '02': SILENT, '04': SILENT,
}
export const songOf = (period) => BY_PERIOD[period] ?? null

const files = import.meta.glob('../sound/*.mp3', { eager: true, import: 'default', query: '?url' })
const KEY = 'tree-music'
let on = false
try { on = localStorage.getItem(KEY) === 'on' } catch { /* 저장소를 못 쓰는 환경 */ }
let song = null
let ctx = null
let playing = null // { file, gain, source }
const buffers = {}
const listeners = new Set()

async function sync() {
  if (!ctx) return
  const want = on ? song : null
  // 아이폰은 무음 모드에서 웹 소리를 꺼 버립니다. 직접 켠 음악이니 음악 앱처럼 나오게 합니다.
  if (navigator.audioSession) navigator.audioSession.type = want ? 'playback' : 'auto'
  if (playing && playing.file !== want?.file) {
    const old = playing
    playing = null
    old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.5)
    old.source?.stop(ctx.currentTime + 3)
  }
  if (!want || playing) return
  const me = (playing = { file: want.file, gain: ctx.createGain(), source: null })
  try {
    buffers[want.file] ??= fetch(files[`../sound/${want.file}.mp3`]).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b))
    const buffer = await buffers[want.file]
    if (playing !== me) return // 받는 사이에 끄거나 곡이 바뀐 경우
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.loopStart = 0.1
    source.loopEnd = 0.1 + want.seconds
    source.connect(me.gain).connect(ctx.destination)
    me.gain.gain.setValueAtTime(0, ctx.currentTime)
    me.gain.gain.setTargetAtTime(0.7, ctx.currentTime, 0.6)
    source.start()
    me.source = source
  } catch {
    delete buffers[want.file]
    if (playing === me) playing = null
  }
}

// 브라우저는 사용자가 화면을 누르기 전에는 소리를 막습니다. 그래서 누르는 순간에 엽니다.
function unlock() {
  const Audio = window.AudioContext ?? window.webkitAudioContext
  if (!Audio) return
  if (navigator.audioSession) navigator.audioSession.type = 'playback'
  ctx ??= new Audio()
  ctx.resume()
  sync()
}
if (on) addEventListener('click', unlock, { once: true, capture: true })
document.addEventListener('visibilitychange', () => {
  if (ctx) document.hidden ? ctx.suspend() : ctx.resume()
})

export function setSong(next) {
  song = next
  sync()
}
export function toggleMusic() {
  on = !on
  try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* 이번에만 유지 */ }
  if (on) unlock()
  else sync()
  listeners.forEach((fn) => fn())
}
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
export const useMusicOn = () => useSyncExternalStore(subscribe, () => on)
