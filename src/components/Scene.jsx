import { useContext, useEffect, useRef, useState } from 'react'
import { colorsOf, PERIODS, PeriodContext } from '../lib/time.js'
import MusicBox from './MusicBox.jsx'
import { art } from '../lib/art.js'

export function Snowfall() {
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
      x: Math.random(), y: Math.random(), r: 6 + Math.random() * 9, p: Math.random() * 6,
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

export default function Scene() {
  return <div className="scene" aria-hidden="true"><Snowfall /></div>
}

// 시간대별 그림을 겹쳐 두고 서서히 바꿉니다. 한 번이라도 보인 그림만 내려받습니다.
function Layers({ className, imageOf }) {
  const period = useContext(PeriodContext)
  const [seen, setSeen] = useState([period])
  if (!seen.includes(period)) setSeen([...seen, period])
  return PERIODS.filter((p) => seen.includes(p) && imageOf(p)).map((p) => (
    <div key={p} className={className} data-on={p === period} style={{ backgroundImage: `url(${art(imageOf(p))})` }} />
  ))
}

// 지평선 위 하늘: 노을이나 별, 그리고 시간에 따라 떠오르고 지는 해와 달
function Sky() {
  const { body, x, y } = colorsOf(useContext(PeriodContext))
  return (
    <div className="sky">
      <Layers className="sky-layer" imageOf={(p) => colorsOf(p).sky} />
      <div className="orbit">
        {['sunrise', 'sun', 'moon'].map((name) => (
          <img key={name} src={art(name)} alt="" data-on={name === body} style={body ? { left: `${x}%`, bottom: `${y}%` } : { left: name === 'moon' ? '88%' : '84%', bottom: '-20%' }} />
        ))}
      </div>
    </div>
  )
}

// 눈밭과 그 뒤의 하늘. 눈밭이 해를 가려서 지평선이 됩니다.
export function Snow() {
  return (
    <>
      <div className="horizon" aria-hidden="true">
        <Sky />
        <Layers className="snow" imageOf={(p) => 'snow-' + p} />
      </div>
      <MusicBox />
    </>
  )
}
