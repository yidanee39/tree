import { createClient } from '@supabase/supabase-js'
import { freeSpot, isFull, MAX_ORNAMENTS, openPage, PER_TREE } from './slots.js'
import { browserId } from './browser.js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const isDemo = !(url && key)

const MESSAGES = {
  code_taken: '이미 누가 쓰고 있는 코드예요. 다른 코드를 적어 주세요.',
  bad_code: '코드는 영문 소문자, 숫자, 하이픈(-)으로 4~20자까지 쓸 수 있어요.',
  not_found: '이 코드로 만든 트리가 없어요.',
  wrong_password: '비밀번호가 달라요. 다시 확인해 주세요.',
  locked: '비밀번호를 여러 번 틀려서 잠겼어요. 10분 뒤에 다시 시도해 주세요.',
  tree_full: '트리 세 그루가 모두 찼어요. 더 달 자리가 없어요.',
}
export const messageOf = (e) =>
  MESSAGES[e?.message] ?? '연결이 원활하지 않아요. 인터넷을 확인하고 다시 시도해 주세요.'

const RESERVED = ['assets', 'index', 'favicon']
export const isValidCode = (c) => /^[a-z0-9-]{4,20}$/.test(c) && !RESERVED.includes(c)

/* ---------- Supabase ---------- */
function supabaseStore() {
  const db = createClient(url, key, { auth: { persistSession: false } })
  const call = async (fn, args) => {
    const { data, error } = await db.rpc(fn, { ...args, p_browser: browserId() })
    if (error) throw new Error(error.message)
    return data
  }
  return {
    createTree: ({ code, style, name, password }) =>
      call('xmas_create_tree', { p_code: code, p_style: style, p_name: name, p_password: password }),
    getTree: (code) => call('xmas_get_tree', { p_code: code }),
    hang: ({ code, page, x, y, kind, nickname, letter, sealed }) =>
      call('xmas_hang_ornament', {
        p_code: code, p_page: page, p_x: x, p_y: y, p_kind: kind, p_nickname: nickname, p_letter: letter, p_sealed: sealed,
      }),
    claim: async (code, password) => {
      const r = await call('xmas_claim_tree', { p_code: code, p_password: password })
      if (r.error) throw new Error(r.error)
    },
  }
}

/* ---------- 데모: 이 브라우저의 localStorage 에만 저장 ---------- */
function demoStore() {
  const OPEN_AT = '2026-12-25T00:00:00+09:00' // schema.sql 의 xmas_open_at 과 같은 값
  const KEY = 'tree-demo-v4'
  const sample = {
    sample: {
      name: '다니', style: 'branch', password: 'santa1', owners: [],
      ornaments: [
        ['reindeer', '민지', '올해도 같이 웃어 줘서 고마워. 내년 겨울에도 붕어빵 먹으러 가자!'],
        ['mitten', '준호', '감기 조심하고 메리 크리스마스!'],
        ['bell', '수아', '좋은 소식만 딸랑딸랑 들려오는 한 해가 되길.'],
        ['gingerbread', '현우', '쿠키 구워서 들고 갈게. 집에 있어야 해!'],
        ['snowman', '하린', '첫눈 오던 날 기억나? 또 눈사람 만들자.'],
        ['candycane', '도윤', '달콤한 연말 보내!'],
        ['star', '서연', '네가 제일 반짝여.'],
      ].map(([kind, nickname, letter], i) => ({ id: 's' + i, slot: i, kind, nickname, letter, writer: '', sealed: i === 2 })),
    },
  }
  let mem = null
  const load = () => {
    if (mem) return mem
    try { mem = JSON.parse(localStorage.getItem(KEY)) } catch { /* 저장소를 못 쓰는 환경 */ }
    return (mem ??= sample)
  }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(mem)) } catch { /* 메모리에만 유지 */ }
  }
  const find = (code) => {
    const db = load()
    if (!Object.hasOwn(db, code)) throw new Error('not_found')
    return db[code]
  }
  return {
    async createTree({ code, style, name, password }) {
      const db = load()
      if (Object.hasOwn(db, code)) throw new Error('code_taken')
      db[code] = { style, name, password, owners: [browserId()], ornaments: [] }
      save()
    },
    async getTree(code) {
      const t = find(code)
      const owner = t.owners.includes(browserId())
      const ornaments = t.ornaments.map(({ letter, writer, ...o }) => {
        const mine = writer === browserId()
        const sealed = Boolean(o.sealed) && Date.now() < Date.parse(OPEN_AT)
        return { ...o, mine, sealed, letter: mine || (owner && !sealed) ? letter : null }
      })
      return { name: t.name, style: t.style, owner, openAt: OPEN_AT, ornaments }
    },
    async hang({ code, page, x, y, kind, nickname, letter, sealed }) {
      const t = find(code)
      if (isFull(t.ornaments, page)) page = openPage(t.ornaments)
      if (page === null) throw new Error('tree_full')
      const taken = new Set(t.ornaments.map((o) => o.slot))
      let slot = page * PER_TREE
      while (taken.has(slot) && slot < MAX_ORNAMENTS) slot++
      ;({ x, y } = freeSpot(t.style, t.ornaments, page, { x, y }))
      const o = { id: `${Date.now()}-${slot}`, slot, x, y, kind, nickname, sealed }
      t.ornaments.push({ ...o, letter, writer: browserId() })
      save()
      return { ...o, mine: true, letter }
    },
    async claim(code, password) {
      const t = find(code)
      if (t.password !== password) throw new Error('wrong_password')
      if (!t.owners.includes(browserId())) t.owners.push(browserId())
      save()
    },
  }
}

export const store = isDemo ? demoStore() : supabaseStore()
