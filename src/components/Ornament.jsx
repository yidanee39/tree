// 오너먼트 10종. 모두 48x48 안에 그리고, 고리(24, 4)를 기준으로 매달립니다.
const Loop = ({ y = 9 }) => (
  <path d={`M24 ${y}V6a2.6 2.6 0 1 1 2.6-2.6`} fill="none" stroke="#e9c46a" strokeWidth="1.6" strokeLinecap="round" />
)

export const ORNAMENTS = {
  bauble: {
    label: '구슬',
    art: (
      <>
        <Loop y={10} />
        <rect x="20" y="8.5" width="8" height="5" rx="1.2" fill="#e9c46a" />
        <circle cx="24" cy="28.5" r="16" fill="#c22f45" />
        <path d="M24 12.5a16 16 0 0 1 0 32c7-4 10-10 10-16s-3-12-10-16z" fill="#9c1f35" />
        <path d="M8.6 24.5c5 3.4 10 3.4 15.4 0s10.400-3.400 15.400 0l.6 4c-5.500 3.700-10.600 3.700-16 0s-10.600-3.700-16 0z" fill="#fbeedb" />
        <circle cx="16" cy="35.500" r="1.500" fill="#e9c46a" /><circle cx="24" cy="38" r="1.500" fill="#e9c46a" /><circle cx="32" cy="35.500" r="1.500" fill="#e9c46a" />
      </>
    ),
  },
  star: {
    label: '별',
    art: (
      <>
        <Loop y={10} />
        <path d="M24 8l5.200 11.200 12.300 1.500-9.100 8.400 2.400 12.100L24 35.200l-10.800 6 2.400-12.100-9.100-8.400 12.300-1.500z" fill="#f4c04e" stroke="#f4c04e" strokeWidth="3" strokeLinejoin="round" />
        <path d="M24 8v18.500l5.200-7.300zM41.500 20.700L24 26.500l8.400 2.600zM34.800 41.200L24 26.500v8.700zM13.200 41.200L24 26.500l-8.400 2.600zM6.500 20.700L24 26.500l-5.200-7.300z" fill="#d99a26" />
      </>
    ),
  },
  snowman: {
    label: '눈사람',
    art: (
      <>
        <Loop y={8} />
        <circle cx="24" cy="34.500" r="11.500" fill="#fdfaf3" />
        <path d="M28 23.700a11.500 11.500 0 0 1-2 22.100c6-4 7.500-14 2-22.100z" fill="#cfdcec" />
        <circle cx="24" cy="19" r="8.500" fill="#fdfaf3" />
        <path d="M16.500 9.500h15v2.600h-15z" fill="#2c3357" /><path d="M19 5h10v5H19z" fill="#2c3357" />
        <path d="M16.500 23.500c5 3.400 10 3.400 15 0l1 3.200c-1 .8-2.200 1.400-3.400 1.800l1.700 6.500-3.900.6-1.300-6.400c-3.600.3-7.200-.6-10-2.500z" fill="#c22f45" />
        <circle cx="21" cy="17.500" r="1.200" fill="#2c3357" /><circle cx="27" cy="17.500" r="1.200" fill="#2c3357" />
        <path d="M24 19.500l6 1.500-6 1z" fill="#ee8b3a" />
        <circle cx="23" cy="34" r="1.200" fill="#2c3357" /><circle cx="23" cy="39" r="1.200" fill="#2c3357" />
      </>
    ),
  },
  gingerbread: {
    label: '진저브레드',
    art: (
      <>
        <Loop y={9} />
        <path d="M24 13v26M11 26.500h26M24 34l-6.500 8M24 34l6.500 8" stroke="#b8713a" strokeWidth="9.500" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M20 26h8v11h-8z" fill="#b8713a" />
        <circle cx="24" cy="16" r="8.500" fill="#b8713a" />
        <path d="M9.500 23.500v6M38.500 23.500v6M13.800 39.500l5.500 4M34.200 39.500l-5.500 4" stroke="#fbeedb" strokeWidth="1.700" strokeLinecap="round" />
        <circle cx="21" cy="15" r="1.200" fill="#4a2a18" /><circle cx="27" cy="15" r="1.200" fill="#4a2a18" />
        <path d="M20.500 18.500q3.500 3 7 0" stroke="#fbeedb" strokeWidth="1.600" fill="none" strokeLinecap="round" />
        <circle cx="24" cy="28" r="1.700" fill="#c22f45" /><circle cx="24" cy="34" r="1.700" fill="#2f8f6b" />
      </>
    ),
  },
  candycane: {
    label: '지팡이 사탕',
    art: (
      <>
        <Loop y={8} />
        <path d="M31 43V19a8.500 8.500 0 0 0-17 0v3" fill="none" stroke="#fdf6ec" strokeWidth="8" strokeLinecap="round" />
        <path d="M31 43V19a8.500 8.500 0 0 0-17 0v3" fill="none" stroke="#c22f45" strokeWidth="8" strokeDasharray="5 5.500" />
        <path d="M22 31.500l9-3 9 3-3.500 3 3.500 4-9-3.500-9 3.500 3.500-4z" fill="#2f8f6b" />
        <circle cx="31" cy="32.500" r="2.800" fill="#1f6b52" />
      </>
    ),
  },
  stocking: {
    label: '양말',
    art: (
      <>
        <Loop y={10} />
        <path d="M16 13h15v16c0 2 1 3 3 4.200 3.500 2 5 4 4.500 7.300-.4 2.600-2.500 4-5.500 4H22c-4 0-6-2.500-6-6.500z" fill="#2f8f6b" transform="matrix(-1 0 0 1 49 0)" />
        <path d="M18 31.200c-1 1-2 1.600-3 2.200-3.500 2-5 4-4.500 7.200.4 2.500 2.500 3.900 5.500 3.900h2.500c1.500-4.500 1.500-9 -.5-13.300z" fill="#c22f45" />
        <path d="M18 19h15v3.500H18zM18 25.500h15V29H18z" fill="#fbeedb" />
        <rect x="15.500" y="9" width="20" height="8" rx="3.500" fill="#fdfaf3" />
      </>
    ),
  },
  bell: {
    label: '종',
    art: (
      <>
        <Loop y={9} />
        <circle cx="24" cy="41" r="4" fill="#8a5a1c" />
        <path d="M24 11c8 0 11 6 11.500 13 .4 6 2 9 5 12.500 1 1.300.3 2.500-1.500 2.500H9c-1.800 0-2.500-1.200-1.500-2.500 3-3.500 4.600-6.500 5-12.500C13 17 16 11 24 11z" fill="#eab23f" />
        <path d="M24 11c8 0 11 6 11.500 13 .4 6 2 9 5 12.500 1 1.300.3 2.500-1.500 2.500H27c4-8 3-20-3-28z" fill="#cb8d23" />
        <path d="M24 13c-3-6-13-6-12 0 .6 3.500 8 3 12 0zm0 0c3-6 13-6 12 0-.6 3.500-8 3-12 0z" fill="#c22f45" />
        <circle cx="24" cy="13" r="2.600" fill="#9c1f35" />
      </>
    ),
  },
  gift: {
    label: '선물 상자',
    art: (
      <>
        <Loop y={9} />
        <path d="M9 24h30v18.500a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2z" fill="#3a6fb0" />
        <path d="M27 24h12v18.500a2 2 0 0 1-2 2H27z" fill="#2b578e" />
        <rect x="6.500" y="17" width="35" height="8.500" rx="1.500" fill="#4c86cb" />
        <path d="M21 17h6v27.500h-6z" fill="#fbeedb" />
        <path d="M24 17C18 5 6 9 10.500 14.500 13 17.300 19 17.500 24 17zm0 0c6-12 18-8 13.500-2.500C35 17.300 29 17.500 24 17z" fill="#f4c04e" />
        <circle cx="24" cy="16.500" r="3" fill="#d99a26" />
      </>
    ),
  },
  reindeer: {
    label: '순록',
    art: (
      <>
        <Loop y={9} />
        <path d="M18 19C12 17 9 13 9 6M12.500 14.500C9 15 6 13.500 4.500 11M30 19c6-2 9-6 9-13M35.500 14.500c3.500.5 6.500-1 8-3.500" fill="none" stroke="#6f4324" strokeWidth="2.800" strokeLinecap="round" />
        <path d="M14 23c-5-3-9-1-10 1 2 4 7 5 11 3zM34 23c5-3 9-1 10 1-2 4-7 5-11 3z" fill="#8d5a34" />
        <path d="M24 13c8 0 11.500 5 11 12-.3 5-2.500 8-3 12.500-.5 4.800-3.500 7.500-8 7.500s-7.500-2.700-8-7.500C15.500 33 13.300 30 13 25c-.5-7 3-12 11-12z" fill="#a86d3f" />
        <ellipse cx="24" cy="37" rx="7.800" ry="7.500" fill="#e2b78a" />
        <circle cx="18.500" cy="25" r="1.800" fill="#2b1a10" /><circle cx="29.500" cy="25" r="1.800" fill="#2b1a10" />
        <ellipse cx="24" cy="34" rx="4.500" ry="3.700" fill="#d3263f" /><circle cx="22.500" cy="32.800" r="1.100" fill="#fbd4d4" />
      </>
    ),
  },
  mitten: {
    label: '벙어리장갑',
    art: (
      <>
        <Loop y={10} />
        <path d="M14 17h18v5c3-3.500 7.500-3.800 9-1.200 1.400 2.400-1 4.700-3.500 7.200-2.600 2.600-4 4-4.500 7.500-.8 6-3.500 9-9.500 9-6.500 0-9.500-3.500-9.500-9.500z" fill="#d9637a" />
        <path d="M14 26l4.500 4 4.500-4 4.500 4 4.500-4v4.500L27.500 34.500l-4.500-4-4.500 4-4.500-4z" fill="#fbeedb" />
        <rect x="11.500" y="9" width="23" height="9" rx="3.500" fill="#fdfaf3" />
        <path d="M17 10.500v6M23 10.500v6M29 10.500v6" stroke="#dccfc0" strokeWidth="1.600" strokeLinecap="round" />
      </>
    ),
  },
}

export const KINDS = Object.keys(ORNAMENTS)

export default function Ornament({ kind }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      {(ORNAMENTS[kind] ?? ORNAMENTS.bauble).art}
    </svg>
  )
}
