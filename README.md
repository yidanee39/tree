# 같이 꾸미는 트리

내 코드로 트리를 만들고 링크(`사이트주소/코드`)를 보내면, 친구들이 닉네임을 적고 오너먼트를 골라 편지와 함께 달아 주는 크리스마스 사이트입니다.

## 실행

```bash
npm install
npm run dev
```

Supabase 키가 없으면 미리보기 모드로 동작합니다. 데이터는 그 브라우저에만 저장되고, 화면 위에서 시간대를 바꿔 볼 수 있습니다. 예시 트리는 `/sample` (비밀번호 `santa1`)입니다.

## Supabase 연결

1. 대시보드 > SQL Editor 에 `supabase/schema.sql` 전체를 붙여넣고 실행합니다. 이름이 모두 `xmas_` 로 시작해서 기존 테이블과 섞이지 않습니다.
2. `.env.example` 을 `.env.local` 로 복사하고 publishable(anon) 키를 넣습니다.
3. `npm run dev` 를 다시 실행합니다. 상단 막대의 글자가 `미리보기 모드`에서 `개발 모드`로 바뀌면 연결된 것입니다. 배포한 사이트에서는 막대가 나오지 않습니다.

## 배포 (Vercel)

1. Vercel 에서 이 레포를 Import 합니다. 빌드 설정은 자동으로 잡힙니다.
2. Environment Variables 에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 를 넣고 배포합니다.

## 고치고 싶을 때

| 바꿀 것 | 파일 |
| --- | --- |
| 시간대 구간 | `src/lib/time.js` |
| 시간대별 하늘과 언덕 색 | `tools/draw.py` 의 `SKY`, `LAND` (고친 뒤 스크립트를 다시 실행) |
| 시간대별 글자색, 해와 달 위치 | `src/styles.css` 의 `[data-period]` |
| 오너먼트 그림 | `src/art/o-*.webp` (종류를 추가하면 `Ornament.jsx` 와 `schema.sql` 의 `kind` 목록도 수정) |
| 오너먼트 자리 | `src/lib/slots.js` |

## 데이터 보호

테이블은 외부에서 직접 읽을 수 없고 SQL 함수로만 접근합니다. 방문자에게는 닉네임과 오너먼트만 보이고, 편지는 트리 비밀번호를 입력해야 읽을 수 있습니다. 쓴 사람은 자기 편지만 그 브라우저의 localStorage 에서 다시 볼 수 있습니다. 비밀번호는 해시로 저장되며 10번 틀리면 10분간 잠깁니다.
