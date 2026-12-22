import { useEffect, useState } from 'react'

// 시간대 구간. start 시각부터 다음 구간 전까지 적용됩니다.
export const PERIODS = [
  { id: 'dawn', label: '새벽', start: 4 },
  { id: 'morning', label: '오전', start: 7 },
  { id: 'noon', label: '정오', start: 11 },
  { id: 'afternoon', label: '오후', start: 14 },
  { id: 'night', label: '밤', start: 18 },
]

export function periodAt(date = new Date()) {
  const h = date.getHours()
  // 자정~새벽 4시는 전날 밤이 이어지는 것으로 봅니다.
  return [...PERIODS].reverse().find((p) => h >= p.start)?.id ?? 'night'
}

export function usePeriod() {
  const [period, setPeriod] = useState(() => periodAt())
  useEffect(() => {
    const t = setInterval(() => setPeriod(periodAt()), 30_000)
    return () => clearInterval(t)
  }, [])
  return period
}
