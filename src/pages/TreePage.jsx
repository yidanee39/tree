import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Tree from '../components/Tree.jsx'
import OwnerActions from '../components/OwnerActions.jsx'
import MyTreeCard from '../components/MyTreeCard.jsx'
import TreeStyles from '../components/TreeStyles.jsx'
import Maker from '../components/Maker.jsx'
import Christmas from '../components/Christmas.jsx'
import LetterModal from '../components/LetterModal.jsx'
import Ornament, { KINDS, ORNAMENTS } from '../components/Ornament.jsx'
import { Snow } from '../components/Scene.jsx'
import { go } from '../lib/router.js'
import { decorOf, freeSpot, isFull, MAX_ORNAMENTS, openPage, pageOf, PER_TREE, roomiest } from '../lib/slots.js'
import { koreanTime } from '../lib/time.js'
import { useDrag, useSwipe } from '../lib/gesture.js'
import { EVE, isChristmas, isEve, useChristmas } from '../lib/christmas.js'
import { useLock } from '../lib/lock.js'
import { forget, myTrees, remember } from '../lib/mine.js'
import { messageOf, store } from '../lib/store.js'

const LETTER_MAX = 200

export default function TreePage({ code }) {
  const [tree, setTree] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const owner = Boolean(tree?.owner) // 서버가 브라우저 ID 로 알려 줍니다
  const [step, setStep] = useState(null) // name > pick > write > done | unlock | owner. null 이면 첫 단계
  const mode = step ?? (owner ? 'owner' : 'name')
  const [page, setPage] = useState(0)
  const [nickname, setNickname] = useState('')
  const [draft, setDraft] = useState(null) // 아직 편지를 안 쓴 내 오너먼트 { kind, page, x, y }
  const [letter, setLetter] = useState('')
  const [sealed, setSealed] = useState(false) // 12월 25일에 열기
  const [password, setPassword] = useState('')
  const [openedId, setOpenedId] = useState(null) // 편지를 펼쳐 본 오너먼트
  const [justHung, setJustHung] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [own] = useState(() => myTrees()[0]) // 내가 세운 트리
  const [wish, setWish] = useState(null) // 다 달고 나서 고르는 내 트리 모양. 고르면 위에 크게 미리 보여 줍니다
  const once = useLock()
  const doneAt = useRef(0)
  // 연타하던 손가락이 새로 나온 버튼까지 누르지 않게 잠깐 기다립니다.
  const calm = (fn) => () => { if (Date.now() - doneAt.current > 700) fn() }

  const load = useCallback(async () => {
    try {
      const t = await store.getTree(code)
      setTree(t)
      setLoadError(null)
      if (t.owner) remember(code, t.name)
    } catch (e) {
      if (e.message === 'not_found') forget(code)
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
  const choosing = mode === 'pick' || mode === 'write'
  const preview = mode === 'done' ? wish : null
  const used = ornaments.length ? Math.max(...ornaments.map(pageOf)) + 1 : 1
  // 달 때 지금 있는 그루가 다 찼으면 빈 그루를 하나 더 보여 줍니다.
  const allFull = Array.from({ length: used }, (_, p) => p).every((p) => isFull(ornaments, p))
  const pages = choosing && allFull && used < MAX_ORNAMENTS / PER_TREE ? used + 1 : used

  const show = (m) => { setStep(m); setError('') }

  const [, tick] = useState(0)
  const opensLater = tree && Date.now() < Date.parse(tree.openAt)
  useEffect(() => {
    if (!tree) return
    const wait = Date.parse(tree.openAt) - Date.now()
    if (wait <= 0 || wait > 86400_000 * 20) return
    // 크리스마스가 되는 순간 다시 그려서 체크박스를 숨기고, 잠긴 편지를 받아 옵니다.
    const t = setTimeout(() => { tick((n) => n + 1); load() }, wait + 300)
    return () => clearTimeout(t)
  }, [tree, load])

  // 편지를 쓰거나 읽는 중에는 끼어들지 않습니다. 주인에게는 자기 트리마다 한 번씩 보여 줍니다.
  const [lit, unlight, relight] = useChristmas(owner ? code : 'guest', Boolean(tree) && !choosing && !openedId && mode !== 'unlock')
  const treeRef = useRef(null)
  const put = (next) => {
    if (isFull(ornaments, page)) return setError('이 그루는 다 찼어요. 다른 그루로 넘겨서 달아 주세요.')
    setError('')
    setDraft({ ...next, ...freeSpot(tree.style, ornaments, page, next), page })
  }
  const drag = useDrag({ treeRef, draft, put, setDraft })
  const swipe = useSwipe((d) => setPage((p) => Math.min(pages - 1, Math.max(0, p + d))))
  // 끌지 않고 누르기만 하면 비어 보이는 자리에 대신 달아 줍니다.
  const choose = (kind) =>
    draft?.page === page ? put({ ...draft, kind }) : put({ kind, ...roomiest(tree.style, ornaments, page) })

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
        </div></section>
      </main>
    )
  }

  const startPick = (e) => {
    e.preventDefault()
    if (!nickname.trim()) return setError('닉네임을 적어 주세요.')
    const p = openPage(ornaments)
    if (p === null) return setError(messageOf({ message: 'tree_full' }))
    setDraft(null)
    setPage(p)
    show('pick')
  }

  const hang = (e) => {
    e.preventDefault()
    if (!letter.trim()) return setError('짧은 인사라도 한 줄 적어 주세요.')
    once(saveLetter)
  }
  const saveLetter = async () => {
    setBusy(true)
    setError('')
    try {
      const o = await store.hang({ code, ...draft, nickname: nickname.trim(), letter: letter.trim(), sealed: opensLater && sealed })
      setTree((t) => ({ ...t, ornaments: [...t.ornaments.filter((x) => x.id !== o.id), o] }))
      setPage(pageOf(o))
      setJustHung(o.id)
      setLetter('')
      setDraft(null)
      setSealed(false)
      doneAt.current = Date.now()
      setWish(null)
      show('done')
    } catch (err) {
      setError(messageOf(err))
    }
    setBusy(false)
  }

  const unlock = (e) => {
    e.preventDefault()
    once(claim)
  }
  const claim = async () => {
    setBusy(true)
    setError('')
    try {
      await store.claim(code, password)
      setPassword('')
      await load()
      show('owner')
    } catch (err) {
      setError(messageOf(err))
    }
    setBusy(false)
  }

  const waiting = ornaments.filter((o) => o.sealed && !o.letter).length
  const opened = ornaments.find((o) => o.id === openedId)
  const open = (o) => {
    setOpenedId(o.id)
    setPage(pageOf(o))
  }
  // 이전·다음은 내가 읽을 수 있는 편지끼리만 넘깁니다. 주인은 전부, 친구는 자기가 쓴 것만.
  const mine = owner ? ornaments : ornaments.filter((o) => o.mine)
  const turn = mine.indexOf(opened)
  const move = turn >= 0 && mine.length > 1 ? (d) => open(mine[(turn + d + mine.length) % mine.length]) : null

  // 크리스마스 장면에서 친구가 볼 것: 남의 트리여도 내가 단 오너먼트와 내 트리가 주인공이 되게 합니다.
  const friendScene = () => {
    const last = mine.at(-1)
    return {
      style: tree.style,
      ornaments,
      page: last ? pageOf(last) : 0,
      line: last
        ? `${tree.name}님의 트리에서 내가 단 ${mine.length > 1 ? `오너먼트 ${mine.length}개` : ORNAMENTS[last.kind]}에도 불이 켜졌어요.`
        : `${tree.name}님의 트리에 불이 켜졌어요.`,
      button: last ? '트리 보러 가기' : '오너먼트 달고 축하하기',
      also: own ? '내 트리도 불 켜러 가기' : '나도 트리 세우기',
      onAlso: () => go(own?.code ?? ''),
    }
  }

  return (
    <main className="layout" data-step={mode}>
      <header className="top">
        {/* 링크로 온 친구에게는 들어오자마자 자기 트리로 가는 길을 보여 줍니다. */}
        {!owner && !choosing && mode !== 'unlock' && (preview
          ? <button className="mytree" onClick={() => setWish(null)}>친구 트리 보기</button>
          : <button className="mytree" onClick={() => go(own?.code ?? '', { name: nickname.trim() })}>{own ? '내 트리 보기' : '나도 트리 만들기'}</button>)}
        <h1>{preview ? '내 트리' : `${tree.name}의 트리`}</h1>
        <p>{preview ? '친구들이 이렇게 꾸며 줄 거예요' : ornaments.length ? `오너먼트 ${ornaments.length}개` : '첫 오너먼트를 기다리고 있어요'}</p>
        {isEve() && !choosing && !preview && <p className="eve">{EVE}</p>}
      </header>

      <section className={drag.held ? 'stage is-dragging' : 'stage'} {...swipe}>
        <Tree
          ref={treeRef}
          style={preview ?? tree.style}
          ornaments={preview ? decorOf(preview) : ornaments}
          page={preview ? 0 : page}
          justHung={justHung}
          onOpen={choosing || preview ? null : open}
          draft={choosing && (drag.held || draft?.page === page) ? draft : null}
          drag={drag}
        />
        {pages > 1 && !preview && (
          <nav className="pager" aria-label="트리 넘기기">
            <button disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="이전 트리">‹</button>
            <span className="dots" role="img" aria-label={`${pages}그루 중 ${page + 1}번째`}>
              {Array.from({ length: pages }, (_, p) => <i key={p} data-on={p === page} />)}
            </span>
            <button disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label="다음 트리">›</button>
          </nav>
        )}
      </section>

      <section className="ground"><Snow />
        <div className="panel">
          {mode === 'name' && (
            <form onSubmit={startPick} noValidate>
              {!owner && !justHung && <p>{tree.name}님이 트리에 초대했어요. 오너먼트를 달고 편지를 남겨 주세요.</p>}
              <label>닉네임
                <input value={nickname} maxLength={10} onChange={(e) => setNickname(e.target.value)} placeholder="누가 다는 오너먼트인가요?" autoComplete="nickname" />
              </label>
              {error && <p className="error" role="alert">{error}</p>}
              <button className="btn">오너먼트 고르기</button>
              <div className="links">
                <button type="button" className="link" onClick={() => show(owner ? 'owner' : 'unlock')}>{owner ? '주인 화면으로' : '내 트리예요, 편지 읽기'}</button>
              </div>
            </form>
          )}

          {mode === 'pick' && (
            <>
              <p>{draft ? `${ORNAMENTS[draft.kind]}, 끌어서 자리를 옮겨도 돼요.` : '마음에 드는 걸 트리로 끌어다 놓으세요.'}</p>
              <div className="kinds" role="radiogroup" aria-label="오너먼트 모양">
                {KINDS.map((k) => (
                  <button key={k} role="radio" aria-checked={k === draft?.kind} title={ORNAMENTS[k]} onClick={() => { if (!drag.moved.current) choose(k); drag.moved.current = false }} onPointerDown={(e) => drag.start(e, k)}>
                    <Ornament kind={k} /><span>{ORNAMENTS[k]}</span>
                  </button>
                ))}
              </div>
              {error && <p className="error" role="alert">{error}</p>}
              <div className="row stick">
                <button className="btn quiet" onClick={() => show('name')}>뒤로</button>
                <button className="btn" onClick={() => {
                  if (!draft) return setError('오너먼트를 먼저 트리에 달아 주세요.')
                  setPage(draft.page)
                  show('write')
                }}>편지 쓰기</button>
              </div>
            </>
          )}

          {mode === 'write' && (
            <form onSubmit={hang} noValidate>
              <label>{tree.name}님에게 보내는 편지
                <textarea autoFocus rows={3} value={letter} maxLength={LETTER_MAX} onChange={(e) => setLetter(e.target.value)} placeholder="메리 크리스마스!" />
              </label>
              <small className="hint"><span>{tree.name}님과 나만 읽을 수 있어요</span><span>{letter.length}/{LETTER_MAX}</span></small>
              {opensLater && (
                <label className="check">
                  <input type="checkbox" checked={sealed} onChange={(e) => setSealed(e.target.checked)} />
                  <span>크리스마스에 열어보게 하기
                    <small>{sealed ? `${tree.name}님은 ${koreanTime(tree.openAt)}부터 읽을 수 있어요` : '체크하지 않으면 바로 읽을 수 있어요'}</small>
                  </span>
                </label>
              )}
              {error && <p className="error" role="alert">{error}</p>}
              <div className="row stick">
                <button type="button" className="btn quiet" onClick={() => show('pick')}>뒤로</button>
                <button className="btn" disabled={busy}>{busy ? '다는 중' : '트리에 달기'}</button>
              </div>
            </form>
          )}

          {mode === 'done' && (
            <>
              <p role="status">{preview ? '이 모양이 마음에 들면 바로 만들 수 있어요.' : '오너먼트를 달았어요. 누르면 내 편지가 열려요.'}</p>
              {owner || own ? (
                <>
                  {!owner && <MyTreeCard own={own} />}
                  <button className="btn quiet" onClick={calm(() => show('name'))}>하나 더 달기</button>
                </>
              ) : (
                <>
                  <p className="next">이번엔 내 트리를 세워 볼까요?</p>
                  <TreeStyles value={wish} onChange={setWish} />
                  <div className="row stick">
                    <button className="btn quiet" onClick={calm(() => show('name'))}>하나 더 달기</button>
                    <button className="btn" onClick={calm(() => go('', { style: wish, name: nickname.trim() }))}>{wish ? '이 트리로 만들기' : '나도 트리 만들기'}</button>
                  </div>
                </>
              )}
            </>
          )}

          {mode === 'unlock' && (
            <form onSubmit={unlock} noValidate>
              <p>비밀번호를 한 번 넣으면 이 브라우저를 주인으로 기억해요.</p>
              <label>트리 비밀번호
                <input autoFocus type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
              </label>
              {error && <p className="error" role="alert">{error}</p>}
              <div className="row">
                <button type="button" className="btn quiet" onClick={() => show(null)}>뒤로</button>
                <button className="btn" disabled={busy || !password}>편지 읽기</button>
              </div>
            </form>
          )}

          {mode === 'owner' && (
            <>
              <p>{ornaments.length
                ? `편지 ${ornaments.length}통이 도착했어요. ${waiting ? `그중 ${waiting}통은 크리스마스에 열려요.` : '오너먼트를 누르면 편지가 열려요.'}`
                : '트리가 섰어요. 친구들에게 공유하면 오너먼트가 하나씩 달려요.'}</p>
              <OwnerActions tree={tree} code={code} page={page} />
              <div className="links">
                <button className="link" onClick={() => show('name')}>오너먼트 달기</button>
                <button className="link" onClick={() => go('')}>트리 하나 더 만들기</button>
              </div>
            </>
          )}
          {!choosing && mode !== 'unlock' && isChristmas() && <button type="button" className="link again" onClick={relight}>🎄 트리에 불 켜지는 장면 다시 보기</button>}
        </div>
        <Maker />
      </section>
      {lit && (owner
        ? <Christmas name={tree.name} style={tree.style} ornaments={ornaments} onClose={unlight}
            line={ornaments.length ? `${tree.name}님에게 온 편지 ${ornaments.length}통이 모두 열렸어요.` : `${tree.name}님의 트리에 불이 켜졌어요.`}
            button={ornaments.length ? '편지 읽기' : '내 트리 보기'} onGo={() => ornaments.length && open(ornaments[0])} />
        : <Christmas {...friendScene()} onClose={unlight} />)}
      {opened && <LetterModal ornament={opened} to={tree.name} owner={owner} onMove={move} onClose={() => setOpenedId(null)} />}
    </main>
  )
}
