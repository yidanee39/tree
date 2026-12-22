import { createContext, useContext, useEffect, useState } from 'react'
import PALETTE from './palette.json'

// 한국 시간 기준으로 두 시간마다 바뀝니다. 색은 palette.json 의 "00", "02", ... "22" 에 있습니다.
export const PERIODS = Object.keys(PALETTE).sort()
export const colorsOf = (period) => PALETTE[period]

export function periodAt(date = new Date()) {
  const hour = (date.getUTCHours() + 9) % 24 // 어디서 접속하든 한국 시간
  return String(hour - (hour % 2)).padStart(2, '0')
}

export function usePeriod() {
  const [period, setPeriod] = useState(() => periodAt())
  useEffect(() => {
    const update = () => setPeriod(periodAt())
    const t = setInterval(update, 30_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return period
}

// 지금 화면에 적용된 시간대. 어두운 종이에는 밝은 크레용 그림을 씁니다.
export const PeriodContext = createContext('12')
export const useDark = () => PALETTE[useContext(PeriodContext)].dark

// "12월 25일 0시" 처럼 한국 시간으로 읽기
export function koreanTime(iso) {
  const d = new Date(new Date(iso).getTime() + 9 * 3600_000)
  const min = d.getUTCMinutes()
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${d.getUTCHours()}시${min ? ` ${min}분` : ''}`
}
