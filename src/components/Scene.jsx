import { useEffect, useRef, useState } from 'react'
import { PERIODS } from '../lib/time.js'
import { art } from '../lib/art.js'

function Snowfall() {
  const ref = useRef(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current
    const g = c.getContext('2d')
    const img = new Image()
    img.src = art('flake')
    let raf, last = performance.now()
    const size = () => { c.width = innerWidth; c.height = innerHeight }
    size()
    const flakes = Array.from({ length: 38 }, () => ({
      x: Math.random(), y: Math.random(), r: 4 + Math.random() * 7, p: Math.random() * 6,
    }))
    const draw = (now) => {
      const dt = Math.min(now - last, 60) / 1000
      last = now
      g.clearRect(0, 0, c.width, c.height)
      if (img.complete && img.naturalWidth) {
        for (const f of flakes) {
          f.y += (dt * (8 + f.r * 3.4)) / c.height
          if (f.y > 1.02) { f.y = -0.02; f.x = Math.random() }
          g.globalAlpha = 0.45 + f.r / 24
          g.drawImage(img, f.x * c.width + Math.sin(now / 1800 + f.p) * 12, f.y * c.height, f.r, f.r)
        }
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    addEventListener('resize', size)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size) }
  }, [])
  return <canvas ref={ref} className="snowfall" aria-hidden="true" />
}

// 시간대별 그림을 겹쳐 두고 서서히 바꿉니다. 한 번이라도 보인 그림만 내려받습니다.
function Layers({ period, name, className }) {
  const [seen, setSeen] = useState([period])
  if (!seen.includes(period)) setSeen([...seen, period])
  return PERIODS.filter((p) => seen.includes(p.id)).map((p) => (
    <div key={p.id} className={className} data-on={p.id === period}
      style={{ backgroundImage: `url(${art(`${name}-${p.id}`)})` }} />
  ))
}

export default function Scene({ period }) {
  return (
    <div className="scene" aria-hidden="true">
      <Layers period={period} name="sky" className="sky" />
      <img className="orb" src={art(period === 'night' ? 'moon' : 'sun')} alt="" />
      <Snowfall />
    </div>
  )
}

export function Hills({ period }) {
  return <div className="hills" aria-hidden="true"><Layers period={period} name="land" className="land" /></div>
}
