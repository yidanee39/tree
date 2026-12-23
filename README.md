# 같이 꾸미는 트리 🎄

트리를 세우고 링크를 보내면, 친구들이 오너먼트를 달고 편지를 남겨 주는 크리스마스 사이트입니다.
가입도 설치도 없이 바로 쓸 수 있습니다.

**👉 https://yidanee39.github.io/tree/**

![아침, 낮, 저녁, 밤의 트리 화면](docs/screens.webp)

## 할 수 있는 것

- **트리 세우기**: 한 줄, 색칠, 가지 트리 중 하나를 고르고 코드를 정하면 나만의 주소가 생깁니다.
- **오너먼트 달기**: 21종 중 하나를 끌어다 원하는 자리에 놓습니다. 많이 겹치면 가까운 빈자리로 비켜 달립니다. 한 그루에 30개, 세 그루까지 모두 90개입니다.
- **편지 쓰기**: 편지는 트리 주인과 쓴 사람만 읽을 수 있습니다. 크리스마스에 열리게 잠가 둘 수도 있습니다.
- **하루를 따라 바뀌는 하늘**: 한국 시간에 맞춰 두 시간마다 해가 뜨고, 노을이 지고, 밤이 내립니다. 시간마다 다른 오르골 캐럴이 흐릅니다(처음에는 무음).
- **크리스마스 당일**: 25일 0시가 되면 폭죽이 터지고, 별부터 차례로 트리에 불이 켜지고, 편지가 열립니다.
- **간직하기**: 주인은 꾸민 트리를 이미지로 저장하고 공유할 수 있습니다.

## 만든 방법

| | |
| --- | --- |
| 화면 | React 19, Vite |
| 데이터 | Supabase (Postgres 함수로만 접근) |
| 배포 | GitHub Pages, GitHub Actions |
| 그림 | Python 으로 크레용 획을 하나하나 그어 만든 그림 (`tools/draw.py`) |
| 소리 | Python 으로 합성한 오르골 (`tools/musicbox.py`). 곡은 모두 오래된 캐럴입니다 |
| 글꼴 | IBM Plex Sans KR (SIL Open Font License) |

## 누가 무엇을 볼 수 있나

로그인 대신 브라우저로 사람을 구분합니다. 처음 접속할 때 만든 비밀 ID 를 localStorage 에 두고, 서버에는 해시만 저장합니다.

| 누구 | 어떻게 알아보나 | 볼 수 있는 편지 |
| --- | --- | --- |
| 트리 주인 | 트리를 만든 브라우저, 또는 비밀번호를 한 번 맞게 넣은 브라우저 | 전부 (잠근 편지는 크리스마스부터) |
| 편지를 쓴 사람 | 그 오너먼트를 단 브라우저 | 자기가 쓴 것 |
| 그 외 방문자 | | 없음 (닉네임과 오너먼트만 보임) |

- 브라우저 기록을 지우거나 다른 기기로 들어오면 새 사람으로 봅니다. 주인은 비밀번호로 다시 확인할 수 있고, 쓴 사람은 되찾을 수 없습니다.
- 비밀번호는 해시로 저장하고, 10번 틀리면 10분간 잠급니다.
- 테이블은 외부에서 직접 읽거나 쓸 수 없습니다. 잠근 편지는 열리는 때까지 주인의 브라우저로 보내지 않습니다.

---

## 개발하기

Node 20.19 이상이 필요합니다.

```bash
npm install
npm run demo   # DB 없이 이 브라우저에만 저장. 예시 트리는 /tree/?sample (비밀번호 santa1)
npm run dev    # 실제 Supabase 에 연결
```

`git pull` 뒤에 `Failed to resolve import` 오류가 나면 `npm install` 을 다시 실행하세요.

크리스마스 장면은 `npm run demo` 의 맨 위 버튼이나 주소 끝에 `#christmas` 를 붙여 미리 볼 수 있습니다.

### Supabase

1. SQL Editor 에서 `supabase/schema.sql` 전체를 실행합니다. 파일이 바뀔 때마다 전체를 다시 실행하면 되고, 기존 데이터는 유지됩니다.
2. `.env` 에 주소와 publishable 키를 넣습니다. 공개해도 되는 키만 넣고, secret 키는 넣지 마세요.

이름이 모두 `xmas_` 로 시작해서 같은 프로젝트의 다른 테이블과 섞이지 않습니다. 한눈에 보는 성적표는 `supabase/summary.sql`, 날짜별로 늘어난 수는 `supabase/stats.sql` 로 볼 수 있습니다.

### 배포

`main` 에 합치면 `.github/workflows/deploy.yml` 이 자동으로 배포합니다. 처음 한 번만 Settings > Pages > Source 를 **GitHub Actions** 로 지정하세요.

### 고치고 싶을 때

| 바꿀 것 | 파일 |
| --- | --- |
| 시간대별 색, 해, 달, 노을 | `src/lib/palette.json` (눈 색을 바꾸면 `tools/draw.py` 도 실행) |
| 트리, 오너먼트, 눈밭 그림 | `tools/draw.py` (실행하면 `src/art` 와 `src/lib/slots.json` 을 새로 만듦) |
| 오르골 곡 | `tools/musicbox.py`, 시간대별 순서는 `src/lib/music.js` |
| 크리스마스 당일 장면 | 글씨, 폭죽, 전구 그림은 `tools/christmas.py`, 날짜는 `src/lib/christmas.js` |
| 카톡 미리보기 그림, 파비콘 | `tools/share.py`, 문구는 `index.html` 의 `og:` 태그. 그림을 바꾸면 파일 이름도 새로 지어야 카톡에 반영됩니다 |
| 맨 아래 만든 사람 이름 | `src/components/Maker.jsx` |

아래는 두 곳을 함께 고쳐야 합니다.

| 바꿀 것 | 화면 | DB (`supabase/schema.sql`) |
| --- | --- | --- |
| 트리 종류 | `src/lib/slots.js` 의 `TREES` | `style` 목록 |
| 오너먼트 종류 | `src/components/Ornament.jsx` | `kind` 목록 |
| 개수와 간격 | `src/lib/slots.js` | `xmas_hang_ornament` |
| 편지가 열리는 때 | `src/lib/store.js` 의 `OPEN_AT` (미리보기 모드용) | `xmas_open_at` |
