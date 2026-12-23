import { useEffect, useState } from 'react'
import Maker from '../components/Maker.jsx'
import Christmas from '../components/Christmas.jsx'
import Tree from '../components/Tree.jsx'
import TreeStyles from '../components/TreeStyles.jsx'
import { Snow } from '../components/Scene.jsx'
import { go, carriedOver, linkOf } from '../lib/router.js'
import { decorOf } from '../lib/slots.js'
import { EVE, isChristmas, isEve, isPreview, nearChristmas, useChristmas } from '../lib/christmas.js'
import { useLock } from '../lib/lock.js'
import { myTrees } from '../lib/mine.js'
import { isDemo, isValidCode, messageOf, store } from '../lib/store.js'

const cleanCode = (v) => v.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20)
const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]).join('')

export default function Home() {
  const [from] = useState(carriedOver)
  const [mode, setMode] = useState(from.style ? 'create' : 'start')
  const [style, setStyle] = useState(from.style ?? 'line')
  const [name, setName] = useState(from.name ?? '')
  const [code, setCode] = useState(randomCode)
  const [password, setPassword] = useState('')
  const [find, setFind] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [mine] = useState(myTrees)
  const once = useLock()
  // 내 트리가 있으면 크리스마스 장면을 예시 트리 대신 내 트리로 보여 줍니다. undefined: 받아 오는 중
  const [own, setOwn] = useState(mine.length && (isDemo || isPreview || nearChristmas()) ? undefined : null)
  useEffect(() => {
    if (own === undefined) store.getTree(mine[0].code).then((t) => setOwn(t.owner ? t : null), () => setOwn(null))
  }, [])
  const [lit, unlight, relight] = useChristmas(own ? mine[0].code : 'guest', mode === 'start' && own !== undefined)

  const show = (m) => { setMode(m); setError('') }

  const create = (e) => {
    e.preventDefault()
    if (!name.trim()) return setError('트리에 붙일 이름을 적어 주세요.')
    if (!isValidCode(code)) return setError(messageOf({ message: 'bad_code' }))
    if (password.length < 6) return setError('비밀번호는 6자 이상으로 정해 주세요.')
    once(saveTree)
  }
  const saveTree = async () => {
    setBusy(true)
    setError('')
    try {
      await store.createTree({ code, style, name: name.trim(), password })
      go(code)
    } catch (err) {
      setError(messageOf(err))
      setBusy(false)
    }
  }

  const visit = async (e) => {
    e.preventDefault()
    if (!find) return setError('친구에게 받은 코드를 적어 주세요.')
    setBusy(true)
    try {
      await store.getTree(find)
      go(find)
    } catch (err) {
      setError(messageOf(err))
      setBusy(false)
    }
  }

  return (
    <main className="layout" data-step={mode}>
      <header className="top"><h1>{mode === 'create' ? '내 트리 세우기' : <>트리를 세우면<br />친구들이 꾸며 줘요</>}</h1>{mode !== 'create' && <p>이 트리 위로 해가 뜨고, 노을이 지고, 밤이 내려요</p>}{isEve() && mode === 'start' && <p className="eve">{EVE}</p>}</header>
      <section className="stage"><Tree style={style} ornaments={decorOf(style)} /></section>
      <section className="ground"><Snow />
        <div className="panel">
          {mode === 'start' && (
            <>
              <div className="ask">
                <p>어떤 트리를 세울까요?</p>
                {mine.length > 0 && <button className="link" onClick={() => (mine.length > 1 ? show('mine') : go(mine[0].code))}>내 트리 보기</button>}
              </div>
              <TreeStyles value={style} onChange={setStyle} />
              <button className="btn stick" onClick={() => show('create')}>이 트리로 만들기</button>
              <div className="links">
                <button className="link" onClick={() => show('find')}>코드로 트리 찾아가기</button>
                {isDemo && <button className="link" onClick={() => go('sample')}>예시 트리 구경하기</button>}
              </div>
              {isChristmas() && <button type="button" className="link again" onClick={relight}>🎄 트리에 불 켜지는 장면 다시 보기</button>}
            </>
          )}
          {mode === 'create' && (
            <form onSubmit={create} noValidate>
              <label><span className="field">이름 <small>{name.trim() ? `‘${name.trim()}의 트리’로 보여요` : '친구들에게 보일 트리 이름이에요'}</small></span>
                <input autoFocus={!from.name} value={name} maxLength={10} onChange={(e) => setName(e.target.value)} placeholder="예: 다니" autoComplete="nickname" />
              </label>
              <label><span className="field">트리 코드 <small>영문 소문자, 숫자, 하이픈(-) 4~20자</small></span>
                <input value={code} onChange={(e) => setCode(cleanCode(e.target.value))} autoCapitalize="none" spellCheck="false" autoComplete="off" />
                <small>친구 초대 주소: {linkOf(code || '코드').replace(/^https?:\/\//, '')}</small>
              </label>
              <label><span className="field">비밀번호 <small>6~30자</small></span>
                <input type="password" value={password} maxLength={30} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              </label>
              <p className="keep">다른 기기에서도 편지를 읽으려면<br /><b>트리 코드와 비밀번호를 꼭 기억해 주세요.</b></p>
              {error && <p className="error" role="alert">{error}</p>}
              <div className="row stick">
                <button type="button" className="btn quiet" onClick={() => show('start')}>뒤로</button>
                <button className="btn" disabled={busy}>{busy ? '만드는 중' : '트리 만들기'}</button>
              </div>
            </form>
          )}
          {mode === 'mine' && (
            <>
              <p>이 브라우저에서 만든 트리예요.</p>
              {mine.map((t) => <button key={t.code} className="btn quiet mine" onClick={() => go(t.code)}><b>{t.name}의 트리</b><small>{t.code}</small></button>)}
              <button className="btn" onClick={() => show('start')}>새 트리 세우기</button>
            </>
          )}
          {mode === 'find' && (
            <form onSubmit={visit} noValidate>
              <label>트리 코드
                <input autoFocus value={find} onChange={(e) => setFind(cleanCode(e.target.value))} autoCapitalize="none" spellCheck="false" autoComplete="off" />
              </label>
              {error && <p className="error" role="alert">{error}</p>}
              <div className="row">
                <button type="button" className="btn quiet" onClick={() => show('start')}>뒤로</button>
                <button className="btn" disabled={busy}>찾아가기</button>
              </div>
            </form>
          )}
        </div>
        <Maker />
      </section>
      {lit && (own
        ? <Christmas name={own.name} style={own.style} ornaments={own.ornaments} button={own.ornaments.length ? '편지 읽기' : '내 트리 보기'} onGo={() => go(mine[0].code)} onClose={unlight}
            line={own.ornaments.length ? `${own.name}님에게 온 편지 ${own.ornaments.length}통이 모두 열렸어요.` : `${own.name}님의 트리에 불이 켜졌어요.`} />
        : <Christmas style={style} ornaments={decorOf(style)} line="오늘 트리를 세워도 늦지 않았어요." button="트리 세우기" onClose={unlight} />)}
    </main>
  )
}
