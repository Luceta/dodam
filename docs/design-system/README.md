# 도담 디자인 시스템

도담정신건강의학과의원(경기 용인시 기흥구 죽전) 홈페이지의 색·글자·간격 체계입니다.

기계가 읽는 사양은 [`tokens.json`](./tokens.json), 대비 수치는
[`accessibility.md`](./accessibility.md)에 있습니다. 실제 값은
`src/app/(frontend)/globals.css`의 `:root`에 들어 있고, 둘이 어긋나지 않는지는
`pnpm check:tokens`가 검사합니다.

---

## 가장 먼저 알아야 할 것

**`--accent`는 브랜드 강조색이 아닙니다.**

shadcn/ui에서 `--accent`는 **hover 표면**입니다. 메뉴에 마우스를 올렸을 때 깔리는
연한 면이지, 브랜드의 강조색이 아닙니다. 여기에 러스트(`#BC6C25`)를 넣으면
**사이트의 모든 hover가 주황색**이 됩니다.

그래서 이름을 나눴습니다.

```
--accent        #EFE9DE   hover 표면 (스톤)        ← shadcn 소유
--brand-accent  #BC6C25   브랜드 강조색 (러스트)     ← 우리 소유
```

이 시스템에서 가장 자주 틀리는 지점입니다.

---

## 세 가지 기본 색

디자인 피드백의 지적 — **"색에 대한 통일과 배열을 다시 해야함. 배경, 메인, 강조,
3가지의 기본 색이 필요한데, 없음."** 이 세 토큰이 그 자리를 채웁니다.

| 자리 | 토큰 | 값 | 출처 |
|---|---|---|---|
| 배경 | `bg` | `#F7F4EF` | 제안서 B안 |
| 메인 | `main` | `#5D7360` | 제안서 B안 |
| 강조 | `brand-accent` | `#BC6C25` | 추천 팔레트 |

나머지 토큰은 전부 이 셋을 쓰기 위한 보조입니다. **새 색을 더하지 마세요.**

## 선택한 팔레트

**바탕·메인·메인 호버는 제안서 B안, 강조는 추천 팔레트**를 씁니다.

B안의 바탕은 병원 히어로 사진 4장의 평균색(`#B6AB92`·`#9F9689`·`#ADA192`·`#CCC1B5`)에서
도출한 따뜻한 석회암 톤입니다. 실제 공간에서 나온 바탕과 세이지 메인(`#5D7360`),
메인 호버(`#43553F`)를 복원했습니다. 메인은 바탕 대비 4.68, 호버는 7.33이며 두 색은
1.57 대비로 구분됩니다. 블록(`surface-tint`) 위 메인 글자는 4.25라 `ink`를 씁니다.

B안의 메인과 강조는 같은 세이지색이어서, 세 번째 축인 강조색은 추천 팔레트의 러스트
(`#BC6C25`)를 유지합니다. 러스트는 배지·아이콘·그래픽 채움에만 쓰고 버튼 바탕이나
본문 글자에는 쓰지 않습니다.

### 파생색

```
line   #E3DCD0 → line-control      #8C867A   1.24 → 3.31   폼 테두리 (tint 위 3.01)
main   #5D7360 → dark main         #778D79   4.68 → 5.00   다크 배경용
hover  #43553F → dark main-hover   #97AC93   7.33 → 7.36   다크 배경용
accent #BC6C25 → brand-accent-text #AA5C0B   3.60 → 4.51   강조 글자
```

다크 값은 라이트 값의 색조와 채도를 유지하고 OKLCH 명도만 조정했습니다.
휴대폰에는 hover가 없으므로 누르는 순간(press)에도 같은 호버색을 쓰고,
커서·밑줄·포커스 링을 함께 둡니다.

| 요소 | hover · press |
|---|---|
| `main` 바탕 버튼(기본·`secondary`), 탭, 페이지 번호 | `bg-main-hover`(글자는 `primary-foreground`). 초진 접수 버튼과 같은 표현 |
| 보조 버튼(`outline`) | 바탕은 흰색(`surface`) 그대로, `border-brand-accent-text` + `text-brand-accent-text`(러스트, 대비 4.51). 초진 접수(main 채움) 옆에서 hover 가 같은 초록으로 겹치지 않게 하고, 스톤 바탕은 페이지 바탕과 겹쳐 쓰지 않는다(2026-11-03 사용자 결정). 러스트를 버튼 바탕에는 쓰지 않는다. 예외: 초진 접수 게시판의 공개글 수정·삭제, 수정 화면의 글 삭제, 다시 불러오기처럼 주 버튼 옆이 아닌 작성자용 테두리 버튼은 hover·누름을 초록(`main-hover`)으로 한다(2026-11-16 사용자 결정) |
| 카드·링크 박스 | `border-main-hover`(테두리만) |
| 텍스트 링크·메뉴 글자·질문 제목·화살표 아이콘 | `text-main-hover`(색만 바뀐다. hover 때 밑줄을 새로 붙이지 않는다) |
| 메뉴 항목, 목록 행 | `bg-accent`/`bg-muted`(`surface-tint` 스톤, 새 색을 만들지 않는다) |
| 카카오톡 문의 버튼 | 브랜드 예외라 `brightness-95` |
| 오른쪽 고정 바 항목 | 6개 항목(전화 포함)이 모두 같다. `<a>` 자체가 정원이고 평소에는 칠하지 않는다. hover·눌림 때 `bg-primary`(main)로 0.2초에 걸쳐 칠해지고 글자·선 아이콘(위치·전화)은 `primary-foreground`가 된다. 브랜드 아이콘은 제 색을 지킨다. 1280px 이상은 원 56px 안에 아이콘 + 라벨이 들어가고(캡슐 폭은 64~72px) 아이콘과 라벨 사이를 띄운다. 긴 라벨 두 줄 안은 아이콘 14px·글자 8.5px·간격 2px(원 안에서 글자가 잘리지 않는 최대라 4px 단위 규칙의 예외), 짧은 라벨 한 줄 안("의원"·"연구소", 기본값)은 아이콘 18px·글자 10px·간격 8px(`space-2`, 4px는 육안으로 붙어 보여 늘렸다), 미만은 원 44~52px에 아이콘만 둔다(라벨은 화면에서만 숨기고 `aria-label`로 남긴다). 키보드 포커스는 링. 세 가지 모양(아이콘 + 라벨 / 아이콘만 / 참고 사이트 단색)은 `/dev/side-bar-compare`(개발 서버)에서 비교 중이며 확정 전이다 |

오른쪽 고정 바는 스크롤하면 화면 세로 중앙 쪽으로 한 번 부드럽게 내려가고(약 60px, `translateY` 0.3초, `prefers-reduced-motion`에서는 전환 없음) 맨 위로 돌아오면 원래 자리로 올라옵니다. 스크롤 양에 비례해 따라다니지 않습니다.

`main` 자체(`bg-primary`·`border-primary`·`text-primary`)를 hover 색으로 쓰지 않습니다. 평상시와 같은 색이라
변화가 보이지 않거나, `main` 바탕 버튼에서는 hover 가 더 밝아 보입니다. `secondary` 바탕은 hover 표면(`accent`)과
같은 `surface-tint` 라서 `hover:bg-accent` 로는 아무 변화도 없습니다.

---

## 쓰는 규칙

### 면은 세 겹

`bg`(석회암) 위에 `surface`(흰 카드), 그 사이를 `surface-tint`(스톤)가 메웁니다.

**흰 카드는 반드시 `line`과 함께 쓰세요.** `surface`와 `bg`의 대비는 1.10 —
거의 같은 밝기라서, 테두리가 없으면 카드가 보이지 않습니다.

### 글자는 두 단계뿐

본문은 `ink`, 보조 설명은 `ink-muted`. **세 번째 회색을 만들지 마세요.**
어두운 면 위에서는 `ink-inverse`(바탕색)를 씁니다 — 순백이 아니라서 화면이
차가워지지 않습니다.

### `main`은 주 액션에만

전화 걸기, 초진 접수, 본문 링크, 포커스 링. **바탕이나 큰 면을 `main`으로 칠하지 마세요.**
사진 톤은 석회암이고, 세이지는 그 위에 놓이는 액션의 색입니다. `surface-tint` 위에서는
`main` 대비가 4.25라 링크 글자에 `ink`를 씁니다.

### `brand-accent`는 글자에 쓰지 않습니다

바탕 대비 3.60, 흰 글자를 올려도 3.95 — **본문으로도 버튼 배경으로도 미달**입니다.
배지 채움·아이콘·그래픽에만 쓰고, 강조한 글자가 필요하면
**`brand-accent-text`**(4.51)를 쓰세요.

### 폼 테두리는 `line-control`

`line`(1.24)은 장식용이라 입력란 테두리나 포커스 링으로 쓰면 WCAG 비텍스트 기준
3:1에 미달합니다. 저시력 사용자에게 보이지 않습니다. 입력란·체크박스에는
`line-control`(3.31)만 씁니다. 블록(`surface-tint`) 위에서도 3.01 로 통과합니다.

### 빨강은 쓰지 않습니다

휴진·마감 같은 상태는 `status-closed`(진한 러스트)로 표시합니다. 병원 화면의 빨간 점은
환자에게 불안을 유발합니다. **오류색 토큰이 없는 것은 누락이 아니라 결정입니다.**
shadcn 이 폼 오류에 쓰는 `--destructive` 도 빨강 대신 `brand-accent-text`(#AA5C0B) 값으로 바꿔 두었습니다.

### 색만으로 구분하지 않습니다

진료 중 / 점심시간 / 휴진은 색과 함께 **항상 글자 라벨**을 둡니다.
초록과 주황 조합이라 적록색각 이상에서 구분이 약해질 수 있습니다.

### 그림자를 쓰지 않습니다

면의 분리는 선(`line`)이 맡습니다. 석회암 바탕에 흰 카드를 띄우는 이 팔레트에서는
그림자보다 선이 정확합니다.

---

## 다크 테마

라이트 토큰의 **색조·채도는 그대로 두고 OKLCH 명도만** 움직여 목표 대비에 닿는 지점을 찾았습니다(라이트 파생색과 같은 방법). 값은 `tokens.json` 각 토큰의 `dark`, 대비는 [`accessibility.md`](./accessibility.md) F절에 있습니다.

| 토큰 | 라이트 | 다크 | 다크에서의 역할 |
|---|---|---|---|
| `bg` | `#F7F4EF` | `#191713` | 석회암 색조를 유지한 짙은 회갈색 바탕 |
| `surface` | `#FFFFFF` | `#23201C` | 카드. 바탕과 거의 같은 밝기라 반드시 `line`과 함께 |
| `surface-tint` | `#EFE9DE` | `#2D2A23` | 블록 |
| `line` | `#E3DCD0` | `#514C44` | 장식선. 다크에서는 카드와 구분되도록 상대적으로 진하게(카드 대비 1.91) |
| `line-control` | `#8C867A` | `#787267` | 폼 테두리. 세 면 모두 3:1 이상 |
| `ink` | `#23251F` | `#EEEBE5` | 본문 |
| `ink-muted` | `#4B4E45` | `#AAA89E` | 보조 글자 |
| `ink-inverse` | `#F7F4EF` | `#191713` | `main` 위 글자. **다크에서는 어두운 바탕색** |
| `main` | `#5D7360` | `#778D79` | 주 액션·바탕 위 링크·포커스 링 |
| `main-hover` | `#43553F` | `#97AC93` | hover·press. 다크에서는 더 밝아짐 |
| `brand-accent` | `#BC6C25` | `#A96121` | 배지·아이콘 채움 |
| `brand-accent-text` | `#AA5C0B` | `#C7813D` | 강조 글자. 다크 블록 위에서도 통과 |
| `brand-accent-soft` | `#DDA15E` | `#6A431D` | 부드러운 강조 면. 글자 금지 |

**다크에서 달라지는 규칙**
- 다크 `main`은 블록(`surface-tint`) 위 대비가 4.00이라, **다크 블록 안의 링크·강조 글자는 `ink`**를 씁니다. 라이트 블록 위 메인 링크도 `ink`를 씁니다.
- 버튼 글자(`ink-inverse`)는 다크에서 어두운 색이 됩니다. `text-primary-foreground`를 쓰면 자동으로 바뀝니다.
- 사진·로고·지도·QR은 어두운 바탕에서 경계가 사라질 수 있으니 `line` 테두리를 둡니다.
- 빨강 금지, 색 점 + 글자, 그림자 대신 선 — 라이트 규칙은 그대로입니다.

**적용 방식**: 사용자 기기의 화면 설정을 자동으로 따릅니다(전환 버튼 없음). 홈페이지는 `globals.css`의 `@media (prefers-color-scheme: dark)`, Tailwind `dark:`도 같은 미디어 쿼리입니다. Payload 관리자도 기기 설정을 따릅니다(`admin.theme: 'all'`).

---

## 글자

제목은 **고운바탕**, 본문은 **Noto Sans KR** 입니다.

명조를 제목에 쓰는 이유는 신뢰감입니다. 정신건강의학과는 환자가 망설이다 찾아오는
곳이라, 제목이 광고처럼 보이면 안 됩니다. 본문은 가독성이 우선이라 고딕을 씁니다.

**본문 기본은 16px / 행간 28px, 긴 설명은 18px / 32px(`body-lg`)** 입니다.
일반적인 웹보다 한 단계 큽니다. 보호자와 중장년층 방문자를 고려한 값이며, **줄이지 마세요.**

글꼴은 모든 기기에서 고운바탕 · Noto Sans KR로 통일합니다. 웹 글꼴이 오기 전에는 기기 글꼴로 먼저 그리고,
그 글꼴의 크기를 웹 글꼴 폭에 맞춰(`globals.css`의 `Dodam Sans Fallback` · `Dodam Serif Fallback`, 애플 기기 기준)
글꼴이 바뀔 때 줄바꿈이 달라지는 것을 줄입니다. 맞춤 값은 `docs/screen-flow.md` 17장의 측정이 근거입니다.

공개 화면의 글꼴 파일은 `public/fonts/v1`에 두고 우리 서버에서 내려 줍니다(방문자 브라우저가 구글에 요청하지 않습니다).
글꼴 선언은 화면을 막지 않게 따로 받습니다(`src/components/site/font-loader.tsx`). 선언을 첫 화면 스타일에 넣으면
조각 314개의 선언(압축 52KB)과 글꼴 파일 때문에 첫 화면이 2초쯤 늦어집니다. 관리자 화면은 `next/font`(`src/lib/fonts.ts`)를 씁니다.
외부 CDN에 의존하지 않는 이유는 제안서 문제 #6(외부 스크립트 25개 + 폰트 정의 2,005개로 페이지당 13MB)의 재발을 막기 위해서입니다.

## 모서리와 간격

기본 모서리는 **6px**(`--radius: 0.375rem`). 0이면 딱딱하고, 크면 소비재 앱처럼 보입니다.
와이어프레임은 2px 였지만 너무 각져 보여, 그보다 부드럽게 6px 로 조정했습니다(2026-10-29 사용자 결정). 알약형은 아래 표의 요소에만 따로 씁니다.
간격은 **4 · 8 · 16 · 24 · 40 · 64** 여섯 단계이며 사이값을 쓰지 않습니다.

shadcn base-nova 의 기본값은 `--radius: 0.625rem`(10px, 프리셋 작게 0.45rem · 크게 0.875rem)입니다.
이 시스템은 그 값을 6px 로 낮춰 두었으므로 shadcn 컴포넌트의 `rounded-lg` 는 여기서 6px 입니다.

| 요소 | 클래스 | 토큰 |
|---|---|---|
| 버튼(`site/button`, `site/link-button`), 탭(`staff-tabs`·내부시설 구역), 페이지 번호, 메뉴 항목, 카드·사진 | `rounded-lg` | `radius-lg` 6px |
| 입력란(`site/input`) | `rounded-md` | `radius-md` 4.8px |
| 배지·태그(상담 요일, 진료 일정 태그) | `rounded-sm` | `radius-sm` 3.6px |
| 홈 하단 문의 버튼(PRD F014 "둥근 버튼"), 오른쪽 고정 바와 hover 원, 진료 상태 점 | `rounded-full` | `radius-pill` |

같은 계열 요소에 서로 다른 단계를 섞지 않습니다(2026-10-29 링크 버튼·탭·페이지 번호를 `rounded-md` → `rounded-lg` 로 정렬).
기준값을 바꿀 때는 `tokens.css` 의 `--radius`, `tokens.json` 의 radius, 이 절의 값을 함께 고칩니다.

## 아이콘

선(stroke) 아이콘만. 굵기 1.5px, 크기 20px 또는 24px. 색은 `ink` 또는 `ink-muted`,
강조가 필요하면 `brand-accent`. **이모지는 쓰지 않습니다.**

예외: 외부 서비스로 가는 링크(카카오톡·네이버 블로그·인스타그램)는 알아보기 쉽게 Simple Icons 브랜드 로고(`react-icons/si`)를 **브랜드 색 타일**(앱 아이콘 모양, 모서리 28%) 안에 둡니다(`ContactIcon`). 카카오톡은 노란 원(`bg-kakao`, #FEE500) 안에 와이어프레임의 둥근 말풍선(`KakaoBubbleIcon`)을, 네이버 블로그는 초록 타일(`bg-naver`, #03C75A) 안에 흰 N을, 인스타그램은 skill-icons 컬러 앱 아이콘(`InstagramColorIcon`, 그라데이션 색은 `--color-instagram-*`)을 씁니다. 이 색들은 이 항목들 밖에는 쓰지 않습니다. 같은 id 의 그라데이션이 한 화면에 여러 개이면 첫 번째가 숨겨진 영역(닫힌 모바일 메뉴)에 있을 때 보이는 아이콘까지 비므로 인스타그램 아이콘은 `useId`로 id 를 따로 만듭니다. 흰 바탕 위 노랑 로고는 대비가 약 1.3:1이라 로고만 칠하지 않고 타일로 둡니다. 로고에 굵기(`strokeWidth`)는 넘기지 않습니다.

예외: 내부시설 사진 크게 보기(`/facilities`)는 사진이 돋보이게 라이트·다크 모두 검은 배경(`bg-photo-viewer/90`, #000000)과 흰 글자·버튼(`text-photo-viewer-foreground`, #FFFFFF)을 씁니다. 이 화면 밖에는 쓰지 않습니다(사용자 결정 2026-11-06).

---

## 토큰 ↔ tokens.css 이름 대응

토큰 블록(`@theme`, 라이트 `:root`, 다크 미디어 쿼리)은 `src/app/(frontend)/tokens.css`에 있다. 공개 화면의 `globals.css`와 1차 어드민 화면의 `src/components/admin/admin.css`가 이 파일을 불러온다(2026-11-05 분리).

| 디자인 시스템 | globals.css |
|---|---|
| `bg` | `--background` |
| `surface` | `--card` · `--popover` · `--sidebar` |
| `surface-tint` | `--secondary` · `--muted` · `--accent` · `--sidebar-accent` |
| `line` | `--border` · `--sidebar-border` |
| `line-control` | `--input` · `--chart-4` |
| `ink` | `--foreground` · `--card-foreground` · `--popover-foreground` · `--sidebar-foreground` |
| `ink-muted` | `--muted-foreground` · `--secondary-foreground` · `--accent-foreground` · `--sidebar-accent-foreground` · `--chart-3` |
| `ink-inverse` | `--primary-foreground` · `--sidebar-primary-foreground` |
| `main` | `--primary` · `--ring` · `--sidebar-primary` · `--sidebar-ring` · `--chart-1` |
| `main-hover` | `--main-hover` |
| `brand-accent` | `--brand-accent` · `--chart-2` |
| `brand-accent-text` | `--brand-accent-text` · `--destructive` |
| `brand-accent-soft` | `--brand-accent-soft` · `--chart-5` |

Tailwind 시맨틱 클래스로 참조하세요:

```
bg-background  text-foreground  bg-card  border-border
bg-primary  text-primary-foreground  ring-ring
bg-brand-accent  text-brand-accent-text  bg-brand-accent-soft  bg-main-hover
```

**하드코딩된 HEX나 Tailwind 기본 팔레트(`zinc-50` 등)를 쓰면 이 체계가 무너집니다.**

---

## 코드에서 지키는 접근성 규칙

2026-10-24 접근성 감사(WCAG 2.2 AA) 결과를 반영한 규칙입니다. 대비 수치는 [`accessibility.md`](./accessibility.md).

| 규칙 | 이유 | 어디에 |
|---|---|---|
| 버튼은 `@/components/site/button` 을 쓴다 | shadcn 기본 hover(`bg-primary/80`)는 글자 대비 3.47 로 미달. 래퍼가 `main-hover`(라이트 7.33 · 다크 7.36)로 바꾼다 | `src/components/site/button.tsx` |
| 본문 링크는 평상시에도 밑줄 | `main` 과 `ink` 의 대비는 3.01 이라 색만으로 구분하지 않는다 (1.4.1) | 래퍼의 `link` variant, 본문 `<a>` |
| 블록(`surface-tint`) 위 강조 글자는 `ink` | `main` 4.25, `brand-accent-text` 4.09 모두 AA 미달 | — |
| 포커스는 불투명 `ring` + 2px 두께 | `ring/50` 은 바탕과 섞여 2.04 | `globals.css` `@layer base` |
| 글자 크기는 `text-display-1` ~ `text-caption` 유틸리티 | 스케일 밖 크기를 막는다. `body` 기본값은 `text-body`(16/28) | `globals.css` `@theme` |
| 제목에는 `font-heading` | 붙이지 않으면 `html { font-sans }` 때문에 고운바탕이 보이지 않는다 | 제목 요소 |
| 요일 진료 표의 휴진 칸은 `surface-tint` 면 + 굵은 글자(빨강 금지) | 상태색 3개의 대비가 낮아 색 대신 면과 굵기로 위계를 준다 | `site/weekly-schedule-cell` |
| 진료 상태는 [점 + 글자 라벨] 한 묶음 | 세 상태색의 상호 대비가 1.44~2.15, 적록색각에서 1.23 | 상태 컴포넌트 |

`prefers-contrast: more` · `forced-colors: active` · `prefers-reduced-motion: reduce` 대응은
`globals.css` 하단에 있습니다.

**Lighthouse 접근성 점수를 AA 충족 근거로 쓰지 마세요.** axe/Lighthouse 는 hover·focus 상태를
검사하지 않습니다. 버튼 hover, 포커스 링, 블록 위 폼과 강조 글자는 손으로 확인합니다.

## shadcn 나머지 토큰 (2026-10-26 정렬)

shadcn 이 요구하는 사이드바·차트·오류·다크 토큰도 **새 색을 만들지 않고** 위 13개 색 토큰에 연결했습니다.
테마의 모든 색 변수가 팔레트 안에 있고, `pnpm check:tokens` 가 이를 검사합니다.

| 토큰 | 연결 |
|---|---|
| `--sidebar-*` 8개 | 바탕 `surface`, 글자 `ink`, 선택 `main`(글자 `ink-inverse`), hover `surface-tint`(글자 `ink-muted`), 선 `line`, 포커스 `main`. 이전 프리셋의 채도 높은 초록은 지웠다 |
| `--chart-*` 5개 | 1 `main`(4.68) · 2 `brand-accent`(3.60) · 3 `ink-muted`(7.73) · 4 `line-control`(3.31) · 5 `brand-accent-soft`(2.05). 괄호는 바탕 대비. **5번은 3:1 미달이라 테두리나 직접 라벨을 함께 둔다.** 계열이 셋 이하면 1~3만 쓴다 |
| `--destructive` | 빨강(#E7000B) 대신 `brand-accent-text`(#AA5C0B). shadcn 이 폼 오류(`aria-invalid`)에 쓰므로 비워 둘 수 없다. 오류는 색만으로 알리지 말고 아이콘 + 글자 안내를 함께 둔다 |
| 다크 미디어 쿼리 블록 | `@media (prefers-color-scheme: dark)` 안의 `:root`가 다크 팔레트(아래 "다크 테마")의 값을 쓴다. 라이트와 같은 연결 규칙(사이드바·차트·오류)을 다크 값으로 그대로 적용한다 |

## 의도된 예외

| 파일 | 사유 |
|---|---|
| `src/app/(frontend)/page.tsx` | `create-next-app` 기본 페이지. 다시 작성할 파일 |
