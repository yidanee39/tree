import { useContext, useEffect } from 'react'
import { PeriodContext } from '../lib/time.js'
import { setSong, songOf, toggleMusic, useMusicOn } from '../lib/music.js'

// 곡이 있는 시간대에만 보이는 오르골 버튼
export default function MusicBox() {
  const song = songOf(useContext(PeriodContext))
  const on = useMusicOn()
  useEffect(() => setSong(song), [song])
  if (!song) return null
  return (
    <button type="button" className="music" aria-pressed={on} onClick={toggleMusic} title={song.title}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 18V6l10-2v11.500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="6.500" cy="18" rx="2.800" ry="2.200" fill="currentColor" /><ellipse cx="16.500" cy="15.700" rx="2.800" ry="2.200" fill="currentColor" />
      </svg>
      오르골 {on ? '끄기' : '켜기'}
    </button>
  )
}
