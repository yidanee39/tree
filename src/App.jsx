import { useEffect, useState } from 'react'
import Scene from './components/Scene.jsx'
import Home from './pages/Home.jsx'
import TreePage from './pages/TreePage.jsx'
import { PERIODS, usePeriod } from './lib/time.js'
import { useCode } from './lib/router.js'
import { isDemo } from './lib/store.js'

const SKY = { dawn: '#34406f', morning: '#7fbbdc', noon: '#469cd6', afternoon: '#e88a5c', night: '#0f1b3d' }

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

  return (
    <>
      <Scene period={period} />
      <div className="page">
        {isDemo && (
          <div className="demo">
            <span>미리보기 모드</span>
            {PERIODS.map((p) => (
              <button key={p.id} aria-pressed={p.id === period} onClick={() => setForced(p.id)}>{p.label}</button>
            ))}
          </div>
        )}
        {code ? (
          <TreePage key={code} code={code} isOwner={owned === code} />
        ) : (
          <Home onCreated={setOwned} />
        )}
      </div>
    </>
  )
}
