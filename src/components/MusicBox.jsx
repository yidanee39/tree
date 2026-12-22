import { useContext, useEffect } from 'react'
import { PeriodContext } from '../lib/time.js'
import { setSong, songOf, toggleMusic, useMusicOn } from '../lib/music.js'

// 오르골을 켜고 끄는 동그란 버튼. 곡이 없는 시간대에는 보이지 않습니다.
export default function MusicBox() {
  const song = songOf(useContext(PeriodContext))
  const on = useMusicOn()
  useEffect(() => setSong(song), [song])
  if (!song) return null
  return (
    <button type="button" className="music" aria-pressed={on} onClick={toggleMusic}
      aria-label={`배경 음악 ${on ? '끄기' : '켜기'}: ${song.title}`} title={song.title}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.500v5h3.200L12 18.500v-13L7.200 9.500z" fill="currentColor" />
        {on ? <path d="M15.300 9.200a4 4 0 0 1 0 5.600M17.900 6.700a7.500 7.500 0 0 1 0 10.600" /> : <path d="M16 9.500l5 5M21 9.500l-5 5" />}
      </svg>
    </button>
  )
}
