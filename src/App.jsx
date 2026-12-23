import { useLayoutEffect } from 'react'
import Scene from './components/Scene.jsx'
import Home from './pages/Home.jsx'
import TreePage from './pages/TreePage.jsx'
import { colorsOf, PeriodContext, usePeriod } from './lib/time.js'
import { useCode } from './lib/router.js'
import { isDemo } from './lib/store.js'
import { previewChristmas } from './lib/christmas.js'
import { art } from './lib/art.js'

export default function App() {
  const period = usePeriod()
  const code = useCode()

  useLayoutEffect(() => {
    const root = document.documentElement
    const { bg, snow, title } = colorsOf(period)
    root.dataset.period = period
    root.style.setProperty('--bg', bg)
    root.style.setProperty('--snow', snow)
    root.style.setProperty('--title', title)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg)
    // 처음 색은 바로 보여 주고, 그다음부터 서서히 바꿉니다.
    const t = setTimeout(() => root.classList.add('ready'), 100)
    return () => clearTimeout(t)
  }, [period])

  const vars = { '--ring': `url(${art('ring')})`, '--paper': `url(${art('paper')})` }

  return (
    <PeriodContext.Provider value={period}>
      <div className="page" style={vars}>
        <Scene />
        {isDemo && <p className="demo">미리보기 모드예요. 이 브라우저에만 저장돼요. <button onClick={previewChristmas}>크리스마스 장면 보기</button></p>}
        {code ? <TreePage key={code} code={code} /> : <Home />}
      </div>
    </PeriodContext.Provider>
  )
}
