import { useEffect, useState } from 'react'
import Scene from './components/Scene.jsx'
import Home from './pages/Home.jsx'
import TreePage from './pages/TreePage.jsx'
import { PeriodContext, usePeriod } from './lib/time.js'
import { useCode } from './lib/router.js'
import { isDemo } from './lib/store.js'
import { art } from './lib/art.js'

const PAPER = { dawn: '#5b5478', morning: '#efdca6', noon: '#bcd3d9', afternoon: '#e3a279', night: '#26314f' }

export default function App() {
  const period = usePeriod()
  const code = useCode()
  // 방금 만든 트리는 비밀번호를 다시 묻지 않고 주인 화면으로 엽니다.
  const [owned, setOwned] = useState(null)

  useEffect(() => {
    document.documentElement.dataset.period = period
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', PAPER[period])
  }, [period])

  const vars = { '--ring': `url(${art('ring')})`, '--paper': `url(${art('paper')})` }

  return (
    <PeriodContext.Provider value={period}>
      <div className="page" style={vars}>
        <Scene />
        {isDemo && <p className="demo">미리보기 모드예요. 이 브라우저에만 저장돼요.</p>}
        {code ? (
          <TreePage key={code} code={code} isOwner={owned === code} />
        ) : (
          <Home onCreated={setOwned} />
        )}
      </div>
    </PeriodContext.Provider>
  )
}
