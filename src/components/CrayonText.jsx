import { useEffect, useRef } from 'react'

// 이름처럼 미리 그려 둘 수 없는 글자를 크레용 결로 씁니다. 글꼴로 쓴 뒤 가장자리를 흔들고 종이 결만큼 지웁니다.
export default function CrayonText({ text, ...props }) {
  const canvas = useRef(null)
  useEffect(() => {
    let gone = false
    const size = 96
    const font = `600 ${size}px "IBM Plex Sans KR", sans-serif`
    const draw = () => {
      if (gone) return
      const c = canvas.current
      const g = c.getContext('2d', { willReadFrequently: true })
      g.font = font
      const w = (c.width = Math.ceil(g.measureText(text).width) + 32)
      const h = (c.height = Math.round(size * 1.4))
      g.font = font
      g.textBaseline = 'middle'
      g.fillStyle = '#fbeecb'
      g.fillText(text, 16, h / 2)
      const from = g.getImageData(0, 0, w, h)
      const to = g.createImageData(w, h)
      const wave = (a, b) => Math.sin(a * 0.21 + b * 0.13) + Math.sin(a * 0.07 - b * 0.29)
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const sx = Math.min(w - 1, Math.max(0, Math.round(x + wave(y, x) * 0.8 + (Math.random() - 0.5) * 2.4)))
        const sy = Math.min(h - 1, Math.max(0, Math.round(y + wave(x, y) * 0.8 + (Math.random() - 0.5) * 2.4)))
        const i = (y * w + x) * 4
        const j = (sy * w + sx) * 4
        const a = from.data[j + 3]
        for (let k = 0; k < 3; k++) to.data[i + k] = from.data[j + k] // 이모지는 제 색 그대로
        to.data[i + 3] = Math.random() < 0.1 ? a * 0.25 : a * 0.96
      }
      g.putImageData(to, 0, 0)
    }
    // 글꼴이 아직 없으면 받은 다음에 씁니다.
    const ready = document.fonts?.load(font, text)
    if (ready) ready.then(draw, draw)
    else draw()
    return () => { gone = true }
  }, [text])
  return <canvas ref={canvas} aria-hidden="true" {...props} />
}
