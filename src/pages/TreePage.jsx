import { useCallback, useEffect, useMemo, useState } from 'react'
import Tree from '../components/Tree.jsx'
import OwnerActions from '../components/OwnerActions.jsx'
import Footer from '../components/Footer.jsx'
import Ornament, { KINDS, ORNAMENTS } from '../components/Ornament.jsx'
import { Snow } from '../components/Scene.jsx'
import { go } from '../lib/router.js'
import { firstFree, PER_TREE } from '../lib/slots.js'
import { myLetters, myTrees } from '../lib/remember.js'
import { messageOf, store } from '../lib/store.js'

const LETTER_MAX = 200

export default function TreePage({ code, isOwner }) {
  const [tree, setTree] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [owner, setOwner] = useState(isOwner || Boolean(myTrees.get(code)))
  const [letters, setLetters] = useState(isOwner ? {} : null) // 비밀번호를 확인한 뒤에만 채워집니다
  const home = owner ? 'owner' : 'name'
  const [mode, setMode] = useState(home) // name > pick > write > done | view | unlock | owner
  const [page, setPage] = useState(0)
  const [nickname, setNickname] = useState('')
  const [kind, setKind] = useState(KINDS[0])
  const [slot, setSlot] = useState(0)
  const [letter, setLetter] = useState('')
  const [password, setPassword] = useState('')
  const [opened, setOpened] = useState(null)
  const [justHung, setJustHung] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      setTree(await store.getTree(code))
      setLoadError(null)
    } catch (e) {
      setLoadError(e)
    }
  }, [code])

  useEffect(() => {
    load()
    const onShow = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [load])

  const ornaments = useMemo(() => [...(tree?.ornaments ?? [])].sort((a, b) => a.slot - b.slot), [tree])
  const taken = useMemo(() => new Set(ornaments.map((o) => o.slot)), [ornaments])
  const choosing = mode === 'pick' || mode === 'write'
  const lastSlot = Math.max(choosing ? firstFree(taken) : 0, choosing ? slot : 0, ...ornaments.map((o) => o.slot))
  const pages = Math.floor(lastSlot / PER_TREE) + 1

  const show = (m) => { setMode(m); setError('') }

  if (!tree) {
    const missing = loadError?.message === 'not_found'
    return (
      <main className="layout">
        <header className="top"><h1>{loadError ? (missing ? '트리를 찾지 못했어요' : '트리를 불러오지 못했어요') : '트리를 불러오는 중'}</h1></header>
        <section className="stage"><Tree ornaments={[]} /></section>
        <section className="ground"><Snow /><div className="panel">
          {loadError && (
            <>
              <p>{missing ? `‘${code}’ 코드로 만든 트리가 없어요. 주소를 다시 확인해 주세요.` : messageOf(loadError)}</p>
              {!missing && <button className="btn" onClick={load}>다시 불러오기</button>}
              <button className="btn quiet" onClick={() => go('')}>첫 화면으로 가기</button>
            </>
          )}
        </div><Footer /></section>
      </main>
    )
  }

  const startPick = (e) => {
    e.preventDefault()
    if (!nickname.trim()) return setError('닉네임을 적어 주세요.')
    const free = firstFree(taken)
    setSlot(free)
    setPage(Math.floor(free / PER_TREE))
    show('pick')
  }

  const hang = async (e) => {
    e.preventDefault()
    if (!letter.trim()) return setError('짧은 인사라도 한 줄 적어 주세요.')
    setBusy(true)
    setError('')
    try {
      const o = await store.hang({ code, slot, kind, nickname: nickname.trim(), letter: letter.trim() })
      myLetters.set(o.id, letter.trim())
      setTree((t) => ({ ...t, ornaments: [...t.ornaments.filter((x) => x.id !== o.id), o] }))
      setPage(Math.floor(o.slot / PER_TREE))
      setJustHung(o.id)
      setLetter('')
      show('done')
    } catch (err) {
      setError(messageOf(err))
    }
    setBusy(false)
  }

  const unlock = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      setLetters(await store.readLetters(code, password))
      setPassword('')
      myTrees.set(code, true)
      setOwner(true)
      await load()
      show('owner')
    } catch (err) {
      setError(messageOf(err))
    }
    setBusy(false)
  }

  const text = opened ? letters?.[opened.id] ?? myLetters.get(opened.id) : undefined

  const open = (o) => {
    setOpened(o)
    setPage(Math.floor(o.slot / PER_TREE))
    show('view')
  }
  const move = (d) => {
    const i = ornaments.findIndex((o) => o.id === opened.id)
    open(ornaments[(i + d + ornaments.length) % ornaments.length])
  }

  return (
    <main className="layout">
      <header className="top">
        <h1>{tree.name}의 트리</h1>
        <p>{ornaments.length ? `오너먼트 ${ornaments.length}개` : '첫 오너먼트를 기다리고 있어요'}</p>
      </header>

      <section className="stage">
        <Tree
          style={tree.style}
          ornaments={ornaments}
          page={page}
          activeId={mode === 'view' ? opened?.id : null}
          justHung={justHung}
          onOpen={open}
          choosing={choosing ? { slot, kind } : null}
          onChoose={setSlot}
        />
        {pages > 1 && (
          <nav className="pager" aria-label="트리 넘기기">
            <button disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="이전 트리">‹</button>
            <span>{page + 1} / {pages}</span>
            <button disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label="다음 트리">›</button>
          </nav>
        )}
      </section>

      <section className="ground"><Snow />
        <div className="panel">
          {mode === 'name' && (
            <form onSubmit={startPick} noValidate>
              <label>닉네임
                <input value={nickname} maxLength={10} onChange={(e) => setNickname(e.target.value)} placeholder="누가 다는 오너먼트인가요?" autoComplete="nickname" />
              </label>
              {error && <p className="error" role="alert">{error}</p>}
              <button className="btn">오너먼트 고르기</button>
              <div className="links">
                <button type="button" className="link" onClick={() => show(owner ? 'owner' : 'unlock')}>{owner ? '주인 화면으로' : '내 트리예요, 편지 읽기'}</button>
                <button type="button" className="link" onClick={() => go('')}>나도 트리 만들기</button>
              </div>
            </form>
          )}

          {mode === 'pick' && (
            <>
              <p>오너먼트를 고르고, 트리에서 달고 싶은 자리를 눌러 보세요.</p>
              <div className="kinds" role="radiogroup" aria-label="오너먼트 모양">
                {KINDS.map((k) => (
                  <button key={k} role="radio" aria-checked={k === kind} onClick={() => setKind(k)}>
                    <Ornament kind={k} /><span>{ORNAMENTS[k]}</span>
                  </button>
                ))}
              </div>
              <div className="row">
                <button className="btn quiet" onClick={() => show('name')}>뒤로</button>
                <button className="btn" onClick={() => show('write')}>편지 쓰기</button>
              </div>
            </>
          )}

          {mode === 'write' && (
            <form onSubmit={hang} noValidate>
              <label>{tree.name}님에게 보내는 편지
                <textarea autoFocus rows={4} value={letter} maxLength={LETTER_MAX} onChange={(e) => setLetter(e.target.value)} placeholder="메리 크리스마스!" />
              </label>
              <small className="hint"><span>{tree.name}님과 나만 읽을 수 있어요</span><span>{letter.length}/{LETTER_MAX}</span></small>
              {error && <p className="error" role="alert">{error}</p>}
              <div className="row">
                <button type="button" className="btn quiet" onClick={() => show('pick')}>뒤로</button>
                <button className="btn" disabled={busy}>{busy ? '다는 중' : '트리에 달기'}</button>
              </div>
            </form>
          )}

          {mode === 'done' && (
            <>
              <p role="status">{nickname.trim()}님의 오너먼트를 달았어요. 오너먼트를 누르면 내가 쓴 편지를 다시 볼 수 있어요.</p>
              <button className="btn" onClick={() => go('')}>나도 트리 만들기</button>
              <button className="btn quiet" onClick={() => show('name')}>하나 더 달기</button>
            </>
          )}

          {mode === 'view' && opened && (
            <article className="letter" aria-live="polite">
              <h2>{opened.nickname}님의 {ORNAMENTS[opened.kind]}</h2>
              {text !== undefined
                ? <p className="hand">{text}</p>
                : <p>{owner ? '비밀번호를 입력하면 편지를 읽을 수 있어요.' : `편지는 ${tree.name}님과 쓴 사람만 읽을 수 있어요.`}</p>}
              {!owner && text !== undefined && <small>내가 쓴 편지예요. 이 브라우저에서만 보여요.</small>}
              <div className="row">
                {ornaments.length > 1 && <button className="btn quiet" onClick={() => move(-1)}>이전</button>}
                <button className="btn" onClick={() => show(owner && text === undefined ? 'unlock' : home)}>
                  {owner && text === undefined ? '편지 읽기' : '닫기'}
                </button>
                {ornaments.length > 1 && <button className="btn quiet" onClick={() => move(1)}>다음</button>}
              </div>
            </article>
          )}

          {mode === 'unlock' && (
            <form onSubmit={unlock} noValidate>
              <label>트리 비밀번호
                <input autoFocus type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
              </label>
              {error && <p className="error" role="alert">{error}</p>}
              <div className="row">
                <button type="button" className="btn quiet" onClick={() => show(home)}>뒤로</button>
                <button className="btn" disabled={busy || !password}>편지 읽기</button>
              </div>
            </form>
          )}

          {mode === 'owner' && (
            <>
              <p>{ornaments.length
                ? `편지 ${ornaments.length}통이 도착했어요. 오너먼트를 누르면 편지가 열려요.`
                : '트리가 섰어요. 친구들에게 공유하면 오너먼트가 하나씩 달려요.'}</p>
              <OwnerActions tree={tree} code={code} page={page} />
              <div className="links">
                {!letters && ornaments.length > 0 && (
                  <button className="link" onClick={() => show('unlock')}>비밀번호 입력하고 편지 읽기</button>
                )}
                <button className="link" onClick={() => show('name')}>오너먼트 달기</button>
              </div>
            </>
          )}
        </div>
        <Footer />
      </section>
    </main>
  )
}
