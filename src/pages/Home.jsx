import { useState } from 'react'
import Tree from '../components/Tree.jsx'
import { Snow } from '../components/Scene.jsx'
import { go, linkOf } from '../lib/router.js'
import { KINDS } from '../components/Ornament.jsx'
import { TREES } from '../lib/slots.js'
import { art } from '../lib/art.js'
import { isDemo, isValidCode, messageOf, store } from '../lib/store.js'

const DECOR = KINDS.map((kind, i) => ({ id: kind, kind, slot: i, nickname: '' }))
const cleanCode = (v) => v.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20)
const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]).join('')

export default function Home({ onCreated }) {
  const [mode, setMode] = useState('start')
  const [style, setStyle] = useState('line')
  const [name, setName] = useState('')
  const [code, setCode] = useState(randomCode)
  const [password, setPassword] = useState('')
  const [find, setFind] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const show = (m) => { setMode(m); setError('') }

  const create = async (e) => {
    e.preventDefault()
    if (!name.trim()) return setError('트리에 붙일 이름을 적어 주세요.')
    if (!isValidCode(code)) return setError(messageOf({ message: 'bad_code' }))
    if (password.length < 6) return setError('비밀번호는 6자 이상으로 정해 주세요.')
    setBusy(true)
    setError('')
    try {
      await store.createTree({ code, style, name: name.trim(), password })
      onCreated(code)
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
    <main className="layout">
      <header className="top"><h1>트리를 세우면<br />친구들이 꾸며 줘요</h1></header>
      <section className="stage"><Tree style={style} ornaments={DECOR} /></section>
      <section className="ground"><Snow />
        <div className="panel">
          {mode === 'start' && (
            <>
              <button className="btn" onClick={() => show('style')}>내 트리 만들기</button>
              <button className="btn quiet" onClick={() => show('find')}>코드로 트리 찾아가기</button>
              {isDemo && <button className="link" onClick={() => go('sample')}>예시 트리 구경하기</button>}
            </>
          )}
          {mode === 'style' && (
            <>
              <p>어떤 트리를 세울까요?</p>
              <div className="styles" role="radiogroup" aria-label="트리 모양">
                {Object.entries(TREES).map(([id, label]) => (
                  <button key={id} role="radio" aria-checked={id === style} onClick={() => setStyle(id)}>
                    <img src={art('tree-' + id)} alt="" /><span>{label}</span>
                  </button>
                ))}
              </div>
              <div className="row">
                <button className="btn quiet" onClick={() => show('start')}>뒤로</button>
                <button className="btn" onClick={() => show('create')}>이 트리로 하기</button>
              </div>
            </>
          )}
          {mode === 'create' && (
            <form onSubmit={create} noValidate>
              <label>이름
                <input autoFocus value={name} maxLength={10} onChange={(e) => setName(e.target.value)} placeholder="트리에 붙일 내 이름" autoComplete="nickname" />
              </label>
              <label>트리 코드
                <input value={code} onChange={(e) => setCode(cleanCode(e.target.value))} autoCapitalize="none" spellCheck="false" autoComplete="off" />
                <small>친구들이 들어올 주소예요: {linkOf(code || '코드')}</small>
              </label>
              <label>비밀번호
                <input type="password" value={password} maxLength={30} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" placeholder="6자 이상" />
                <small>받은 편지를 읽을 때 써요. 다시 찾을 수 없으니 꼭 기억해 주세요.</small>
              </label>
              {error && <p className="error" role="alert">{error}</p>}
              <div className="row">
                <button type="button" className="btn quiet" onClick={() => show('style')}>뒤로</button>
                <button className="btn" disabled={busy}>{busy ? '만드는 중' : '트리 만들기'}</button>
              </div>
            </form>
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
      </section>
    </main>
  )
}
