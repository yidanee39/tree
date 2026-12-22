import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 폰트 조각을 CSS 안에 넣지 않고, 화면에 필요한 글자만 내려받게 합니다.
// GitHub Pages 주소가 yidanee39.github.io/tree/ 라서 base 가 /tree/ 입니다.
export default defineConfig({ base: '/tree/', plugins: [react()], build: { assetsInlineLimit: 0 } })
