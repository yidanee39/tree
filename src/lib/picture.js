import { art } from './art.js'
import { PER_TREE, placeOf } from './slots.js'
import { colorsOf } from './time.js'
import { linkOf } from './router.js'

const W = 1080, H = 1350
const load = async (name) => createImageBitmap(await (await fetch(art(name))).blob())

// 지금 보고 있는 트리를 1080x1350 PNG 로 그립니다.
export async function drawPicture({ tree, code, page, period, dark }) {
  const d = dark ? '-dark' : ''
  const here = tree.ornaments.filter((o) => Math.floor(o.slot / PER_TREE) === page)
  const kinds = [...new Set(here.map((o) => o.kind))]
  const [treeImg, snow, paper, ...ornaments] = await Promise.all(
    [`tree-${tree.style}${d}`, `snow-${period}`, 'paper', ...kinds.map((k) => `o-${k}${d}`)].map(load))
  const { body, x, y, sky } = colorsOf(period)
  const [skyImg, bodyImg] = await Promise.all([sky && load(sky), body && load(body)])
  const title = `${tree.name}의 트리`
  const font = "'IBM Plex Sans KR', 'Apple SD Gothic Neo', sans-serif"
  await Promise.all([document.fonts.load(`600 64px ${font}`, title), document.fonts.load(`400 30px ${font}`, '오너먼트 0개')]).catch(() => {})

  const css = getComputedStyle(document.documentElement)
  const color = (name) => css.getPropertyValue(name).trim()
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')
  g.fillStyle = color('--bg'); g.fillRect(0, 0, W, H)
  g.fillStyle = g.createPattern(paper, 'repeat'); g.fillRect(0, 0, W, H)
  const horizon = 1166
  if (skyImg) g.drawImage(skyImg, (W - skyImg.width) / 2, horizon - skyImg.height)
  if (bodyImg) g.drawImage(bodyImg, (x / 100) * W - 110, horizon - (y / 100) * 900 - 96)
  g.drawImage(snow, (W - snow.width) / 2, 1120)

  const tw = 860, th = (tw * 970) / 780, tx = (W - tw) / 2, ty = 196
  g.drawImage(treeImg, tx, ty, tw, th)
  for (const o of here) {
    const [x, y] = placeOf(tree.style, o)
    const s = tw * 0.154
    g.drawImage(ornaments[kinds.indexOf(o.kind)], tx + (x / 100) * tw - s / 2, ty + (y / 100) * th - tw * 0.008, s, s)
  }

  g.fillStyle = color('--title')
  g.font = `600 64px ${font}`; g.fillText(title, 64, 122)
  g.font = `400 30px ${font}`; g.fillText(`오너먼트 ${tree.ornaments.length}개`, 66, 172)
  g.fillStyle = color('--navy')
  g.globalAlpha = 0.5 // 주소는 그림을 방해하지 않게 옅게
  g.font = `400 22px ${font}`; g.textAlign = 'center'
  g.fillText(linkOf(code).replace(/^https?:\/\//, ''), W / 2, H - 28)

  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('no_image'))), 'image/png'))
}
