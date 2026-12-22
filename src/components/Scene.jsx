import { useEffect, useRef } from 'react'
import { PERIODS } from '../lib/time.js'

function Snowfall() {
  const ref = useRef(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current
    const g = c.getContext('2d')
    let raf, last = performance.now()
    const size = () => { c.width = innerWidth; c.height = innerHeight }
    size()
    const flakes = Array.from({ length: 46 }, () => ({
      x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.4, p: Math.random() * 6,
    }))
    const draw = (now) => {
      const dt = Math.min(now - last, 60) / 1000
      last = now
      g.clearRect(0, 0, c.width, c.height)
      g.fillStyle = 'rgba(255,255,255,.85)'
      g.beginPath()
      for (const f of flakes) {
        f.y += (dt * (12 + f.r * 11)) / c.height
        if (f.y > 1.02) { f.y = -0.02; f.x = Math.random() }
        const x = f.x * c.width + Math.sin(now / 1800 + f.p) * 12
        g.moveTo(x + f.r, f.y * c.height)
        g.arc(x, f.y * c.height, f.r, 0, 7)
      }
      g.fill()
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    addEventListener('resize', size)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size) }
  }, [])
  return <canvas ref={ref} className="snowfall" aria-hidden="true" />
}

const STARS = Array.from({ length: 42 }, (_, i) => [(i * 61.8) % 100, (i * 37.7) % 62, 1 + (i % 3) * 0.7])

export default function Scene({ period }) {
  return (
    <div className="scene" aria-hidden="true">
      {PERIODS.map((p) => (
        <div key={p.id} className={`sky sky-${p.id}`} data-on={p.id === period} />
      ))}
      <div className="stars">
        {STARS.map(([x, y, r], i) => (
          <i key={i} style={{ left: x + '%', top: y + '%', width: r * 2, height: r * 2 }} />
        ))}
      </div>
      <div className="orb" />
      <Snowfall />
    </div>
  )
}

const pine = (x, y, s) => `M${x} ${y - 46 * s}l${15 * s} ${46 * s}h${-30 * s}z`

export function Hills() {
  return (
    <svg className="hills" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className="hill-far" d="M0 130C150 60 300 70 440 120S720 150 860 90s240-30 340 20v150H0z" />
      <path className="hill-pine" d={[[60, 150, 1], [92, 156, 1.3], [380, 140, 0.8], [410, 146, 1.1], [445, 152, .8], [778, 150, 1], [812, 144, 1.3], [845, 140, .9], [1090, 134, 1.2], [1126, 138, 0.9]].map((a) => pine(...a)).join('')} />
      <path className="hill-near" d="M0 170c180-50 330-30 500 0s330 20 460-10 180-20 240 0v100H0z" />
    </svg>
  )
}
