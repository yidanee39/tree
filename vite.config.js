import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import palette from './src/lib/palette.json' with { type: 'json' }

// 폰트 조각을 CSS 안에 넣지 않고, 화면에 필요한 글자만 내려받게 합니다.
// GitHub Pages 주소가 yidanee39.github.io/tree/ 라서 base 가 /tree/ 입니다.
// 첫 화면부터 지금 시간대의 색으로 시작하게 합니다. (React 가 뜨기 전에 다른 시간대 색이 번쩍이지 않도록)
const firstColor = {
  name: 'first-color',
  transformIndexHtml: () => [{
    tag: 'script',
    injectTo: 'head-prepend',
    children: `(function(){var h=(new Date().getUTCHours()+9)%24;var c=${JSON.stringify(Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, v.bg])))};document.documentElement.style.setProperty('--bg',c[('0'+(h-h%2)).slice(-2)])})()`,
  }],
}

export default defineConfig({ base: '/tree/', plugins: [react(), firstColor], build: { assetsInlineLimit: 0 } })
