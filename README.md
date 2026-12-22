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
| 두 시간마다 바뀌는 종이, 눈, 글자 색과 해, 달, 노을 (한국 시간 기준) | `src/lib/palette.json` (눈 색을 바꾸면 `tools/draw.py` 도 다시 실행) |
| 그림 (트리 3종, 오너먼트 21종, 눈밭) | `tools/draw.py` (고친 뒤 실행하면 `src/art` 와 오너먼트 자리 `slots.json` 이 새로 만들어짐) |
| 시간대별 오르골 곡 | `src/lib/music.js`, 소리는 `tools/musicbox.py` 로 직접 합성 |
| 카톡 미리보기 그림, 파비콘 | `tools/share.py`, 문구는 `index.html` 의 `og:` 태그 |

트리나 오너먼트 종류를 추가하면 `slots.js` / `Ornament.jsx` 의 이름 목록과 `schema.sql` 의 `style` / `kind` 목록도 함께 고쳐야 합니다.

## 오너먼트와 편지

- 끌어다 놓은 위치를 그대로 저장합니다. 다른 오너먼트와 절반 넘게 겹치면 가장 가까운 빈자리로 비켜 달립니다. 한 그루에 30개, 세 그루까지 모두 90개입니다. 개수를 바꾸려면 `src/lib/slots.js` 와 `schema.sql` 의 `xmas_hang_ornament` 를 함께 고칩니다.
- 편지를 쓸 때 "크리스마스에 열어보게 하기"를 고르면 그때까지 주인에게 내용을 보내지 않습니다. 날짜는 `schema.sql` 의 `xmas_open_at` 에 있습니다(미리보기 모드는 `src/lib/store.js` 의 `OPEN_AT`).

## 사용자 구분

로그인 없이 브라우저로 구분합니다. 처음 접속할 때 만든 비밀 ID 를 localStorage(`tree-browser-id`)에 두고, 서버에는 해시만 저장합니다.

내가 만든 트리의 코드와 이름도 localStorage(`tree-mine`)에 두고 첫 화면의 "내 트리 보기"에 씁니다. 주인 확인에는 쓰지 않습니다.

| 누구 | 어떻게 알아보나 | 볼 수 있는 편지 |
| --- | --- | --- |
| 트리 주인 | 트리를 만든 브라우저, 또는 비밀번호를 한 번 맞게 넣은 브라우저 | 전부 (25일에 열리게 한 편지는 그때부터) |
| 편지를 쓴 사람 | 그 오너먼트를 단 브라우저 | 자기가 쓴 것만 |
| 그 외 방문자 | | 없음 (닉네임과 오너먼트만 보임) |

브라우저 기록을 지우거나 다른 기기로 들어오면 새 브라우저로 봅니다. 주인은 비밀번호로 다시 확인할 수 있고, 쓴 사람은 되찾을 수 없습니다. 비밀번호는 해시로 저장되며 10번 틀리면 10분간 잠깁니다. 테이블은 외부에서 직접 읽을 수 없습니다.
