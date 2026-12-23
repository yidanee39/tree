// 이 기기가 그리지 못해 네모(□)로 나오는 글자를 찾습니다. 글자를 작게 그려 보고 "없는 글자"의 그림과 같은지 견줍니다.
const S = 24
let pen
const paint = (ch) => {
  if (!pen) {
    const c = document.createElement('canvas')
    c.width = S * 2
    c.height = S * 2
    pen = c.getContext('2d', { willReadFrequently: true })
    pen.font = `${S}px sans-serif`
    pen.textBaseline = 'middle'
  }
  pen.clearRect(0, 0, S * 2, S * 2)
  pen.fillText(ch, 2, S)
  return pen.getImageData(0, 0, S * 2, S * 2).data
}
const same = (a, b) => a.every((v, i) => v === b[i])
const colorful = (d) => {
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40 && Math.max(d[i], d[i + 1], d[i + 2]) > 30) return true
  return false
}
const NONE = ['\u{10ffff}', '\u{1faff}'] // 어느 글꼴에도 없는 글자

const drawable = (ch) => {
  if (/^[\p{L}\p{N}\s]+$/u.test(ch)) return true
  const d = paint(ch)
  // 기본이 그림인 이모지는 색이 있어야 정상입니다.
  if (/^\p{Emoji_Presentation}/u.test(ch) && !colorful(d)) return false
  const copy = d.slice()
  return !NONE.some((n) => same(copy, paint(n)))
}
const split = (text) => (Intl.Segmenter ? Array.from(new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(text), (s) => s.segment) : Array.from(text))

// 네모로 보일 글자를 뺀 이름. 다 빠지면 빈 문자열입니다.
export function showable(text) {
  try {
    return split(text).filter(drawable).join('').trim()
  } catch {
    return text
  }
}
