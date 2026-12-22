# 같이 꾸미는 트리

내 코드로 트리를 만들고 링크(`https://yidanee39.github.io/tree/?코드`)를 보내면, 친구들이 닉네임을 적고 오너먼트를 골라 편지와 함께 달아 주는 크리스마스 사이트입니다.

## 실행

```bash
npm install
npm run dev
```

Node 20.19 이상이 필요합니다. `git pull` 뒤에 `Failed to resolve import` 오류가 나면 `npm install` 을 다시 실행하세요.

`npm run demo` 로 켜면 DB 없이 그 브라우저에만 저장하는 미리보기 모드로 동작합니다. 예시 트리는 `/tree/?sample` (비밀번호 `santa1`)입니다.

## Supabase 연결

주소와 publishable 키는 `.env` 에 들어 있습니다. 대시보드 > SQL Editor 에서 `supabase/schema.sql` 전체를 실행하세요. 이 파일이 바뀌었을 때도 전체를 다시 실행하면 됩니다(기존 데이터는 유지됩니다). 이름이 모두 `xmas_` 로 시작해서 기존 테이블과 섞이지 않습니다.

## 배포 (GitHub Pages)

`main` 브랜치에 올라가면 `.github/workflows/deploy.yml` 이 자동으로 빌드해서 https://yidanee39.github.io/tree/ 에 배포합니다. 처음 한 번만 Settings > Pages > Source 를 **GitHub Actions** 로 지정하세요.

## 고치고 싶을 때

| 바꿀 것 | 파일 |
| --- | --- |
| 시간대 구간 (한국 시간 기준) | `src/lib/time.js` |
| 시간대별 종이 색과 글자색 | `src/styles.css` 의 `[data-period]` |
| 그림 (트리 3종, 오너먼트 10종, 눈밭) | `tools/draw.py` (고친 뒤 실행하면 `src/art` 와 오너먼트 자리 `slots.json` 이 새로 만들어짐) |
| 하단 카피라이트 | `src/components/Footer.jsx` |

트리나 오너먼트 종류를 추가하면 `slots.js` / `Ornament.jsx` 의 이름 목록과 `schema.sql` 의 `style` / `kind` 목록도 함께 고쳐야 합니다.

## 트리 주인 구분

트리를 만들 때 정한 비밀번호로 구분합니다. 트리를 만들었거나 비밀번호를 한 번 맞게 입력한 브라우저는 주인 화면(이미지 저장, 공유)을 기억하지만, 받은 편지는 비밀번호를 입력해야만 열립니다.

## 데이터 보호

테이블은 외부에서 직접 읽을 수 없고 SQL 함수로만 접근합니다. 방문자에게는 닉네임과 오너먼트만 보이고, 편지는 트리 비밀번호를 입력해야 읽을 수 있습니다. 쓴 사람은 자기 편지만 그 브라우저의 localStorage 에서 다시 볼 수 있습니다. 비밀번호는 해시로 저장되며 10번 틀리면 10분간 잠깁니다.
