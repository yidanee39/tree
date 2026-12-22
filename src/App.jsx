import { useEffect, useState } from 'react'
import Scene from './components/Scene.jsx'
import Home from './pages/Home.jsx'
import TreePage from './pages/TreePage.jsx'
import { PERIODS, usePeriod } from './lib/time.js'
import { useCode } from './lib/router.js'
import { isDemo } from './lib/store.js'
import { art } from './lib/art.js'

const SKY = { dawn: '#4d4c76', morning: '#93b8c4', noon: '#6c9fba', afternoon: '#c9794f', night: '#1f2745' }

export default function App() {
  const now = usePeriod()
  const [forced, setForced] = useState(null)
  const period = forced ?? now
  const code = useCode()
  // 방금 만든 트리는 비밀번호를 다시 묻지 않고 주인 화면으로 엽니다.
  const [owned, setOwned] = useState(null)

  useEffect(() => {
    document.documentElement.dataset.period = period
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', SKY[period])
  }, [period])

  const root = { '--btn': `url(${art('btn')})`, '--ring': `url(${art('ring')})`, '--paper': `url(${art('paper')})` }

  return (
    <>
      <Scene period={period} />
      <div className="page" style={root}>
        {(isDemo || import.meta.env.DEV) && (
          <div className="demo">
            <span>{isDemo ? '미리보기 모드' : '개발 모드'}</span>
            {PERIODS.map((p) => (
              <button key={p.id} aria-pressed={p.id === period} onClick={() => setForced(p.id)}>{p.label}</button>
            ))}
          </div>
        )}
        {code ? (
          <TreePage key={code} code={code} period={period} isOwner={owned === code} />
        ) : (
          <Home period={period} onCreated={setOwned} />
        )}
      </div>
    </>
  )
}
