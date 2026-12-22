// src/art 의 그림을 이름으로 찾습니다. 예: art('tree')
const files = import.meta.glob('../art/*.webp', { eager: true, import: 'default', query: '?url' })
export const art = (name) => files[`../art/${name}.webp`]
