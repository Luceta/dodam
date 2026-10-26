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
| 메인 | `main` | `#606C38` | 추천 팔레트 |
| 강조 | `brand-accent` | `#BC6C25` | 추천 팔레트 |

나머지 토큰은 전부 이 셋을 쓰기 위한 보조입니다. **새 색을 더하지 마세요.**

## 두 출처를 왜 나눴나

**바탕과 분위기는 B안, 액션은 추천 팔레트** 입니다.

B안 팔레트는 병원 히어로 사진 4장의 평균색(`#B6AB92`·`#9F9689`·`#ADA192`·`#CCC1B5`)에서
도출한 따뜻한 석회암 톤입니다. **실제 공간에서 나온 색**이라 바탕·면·선·글자는 그대로 씁니다.

문제는 액션 색이었습니다.

```
B안 세이지   #5D7360   바탕 대비 4.68   채도 0.039 — 거의 회색
추천 올리브  #606C38   바탕 대비 5.17   채도 0.076
```

세이지는 채도가 너무 낮아 버튼에 칠하면 **비활성 상태로 오해받을 위험**이 있었고,
B안에는 강조색 자리가 아예 비어 있었습니다 — 초록 계열이 `주 색`과 `주 색 hover`
둘뿐이라 세 번째 축이 없었습니다. 디자인 피드백의 "강조가 없음"은 주관적 인상이 아니라
**팔레트 구조상 실제로 비어 있던 자리**였습니다.

바탕을 B안으로 되돌려도 올리브는 5.17로 세이지(4.68)를 앞섭니다 —
**분위기를 포기하지 않고 액션만 또렷하게** 만든 조합입니다.

### 파생색 3개는 지어낸 색이 아닙니다

```
line  #E3DCD0 → line-control      #8C867A   1.24 → 3.31   폼 테두리 (tint 위 3.01)
main  #606C38 → main-hover        #4C5724   5.17 → 7.10   hover
accent#BC6C25 → brand-accent-text #AA5C0B   3.60 → 4.51   강조 글자
```

원본의 **색조(hue)와 채도(chroma)를 고정하고 명도(lightness)만** OKLCH에서 움직여
목표 대비에 닿는 지점을 역산했습니다. 새 색조를 만든 게 아니라 같은 색의
밝기 단계를 뽑은 것이라, 팔레트 밖으로 나가지 않습니다.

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
사진 톤은 석회암이고, 초록은 그 위에 놓이는 액션의 색입니다.

### `brand-accent`는 글자에 쓰지 않습니다

바탕 대비 3.60, 흰 글자를 올려도 3.95 — **본문으로도 버튼 배경으로도 미달**입니다.
배지 채움·아이콘·그래픽에만 쓰고, 강조한 글자가 필요하면
**`brand-accent-text`**(4.51)를 쓰세요.

### 폼 테두리는 `line-control`

`line`(1.24)은 장식용이라 입력란 테두리나 포커스 링으로 쓰면 WCAG 비텍스트 기준
3:1에 미달합니다. 저시력 사용자에게 보이지 않습니다. 입력란·체크박스에는
`line-control`(3.31)만 씁니다. 블록(`surface-tint`) 위에서도 3.01 로 통과합니다.

### 빨강은 쓰지 않습니다

휴진·마감 같은 상태는 `status-closed`(회녹색)로 표시합니다. 병원 화면의 빨간 점은
환자에게 불안을 유발합니다. **오류색 토큰이 없는 것은 누락이 아니라 결정입니다.**
shadcn 이 폼 오류에 쓰는 `--destructive` 도 빨강 대신 `brand-accent-text`(#AA5C0B) 값으로 바꿔 두었습니다.

### 색만으로 구분하지 않습니다

진료 중 / 점심시간 / 휴진은 색과 함께 **항상 글자 라벨**을 둡니다.
초록과 주황 조합이라 적록색각 이상에서 구분이 약해질 수 있습니다.

### 그림자를 쓰지 않습니다

면의 분리는 선(`line`)이 맡습니다. 석회암 바탕에 흰 카드를 띄우는 이 팔레트에서는
그림자보다 선이 정확합니다.

---

## 글자

제목은 **고운바탕**, 본문은 **Pretendard** 입니다.

명조를 제목에 쓰는 이유는 신뢰감입니다. 정신건강의학과는 환자가 망설이다 찾아오는
곳이라, 제목이 광고처럼 보이면 안 됩니다. 본문은 가독성이 우선이라 고딕을 씁니다.

**본문 기본은 16px / 행간 28px, 긴 설명은 18px / 32px(`body-lg`)** 입니다.
일반적인 웹보다 한 단계 큽니다. 보호자와 중장년층 방문자를 고려한 값이며, **줄이지 마세요.**

폴백은 제네릭(`serif` · `system-ui, sans-serif`)만 둡니다. next/font 가 폰트를 해시 이름으로 로드하므로
`"Lora"` 같은 이름을 적어도 받아 온 웹폰트가 아니라 사용자 기기의 설치 폰트만 가리킵니다.
크기를 맞춘 로컬 폴백은 next/font(`adjustFontFallback`)가 자동으로 만듭니다. (2026-10-24 Lora·Noto Sans 로더 제거)

Pretendard는 `public/fonts/PretendardVariable.woff2`(2.0MB)에 로컬로 둡니다.
CDN에 의존하지 않는 이유는 제안서 문제 #6(외부 스크립트 25개 + 폰트 정의 2,005개로
페이지당 13MB)의 재발을 막기 위해서입니다.

## 모서리와 간격

기본 모서리는 **2px**(`--radius: 0.125rem`). 0이면 딱딱하고, 크면 소비재 앱처럼 보입니다.
간격은 **4 · 8 · 16 · 24 · 40 · 64** 여섯 단계이며 사이값을 쓰지 않습니다.

## 아이콘

선(stroke) 아이콘만. 굵기 1.5px, 크기 20px 또는 24px. 색은 `ink` 또는 `ink-muted`,
강조가 필요하면 `brand-accent`. **이모지는 쓰지 않습니다.**

---

## 토큰 ↔ globals.css 이름 대응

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
| 버튼은 `@/components/site/button` 을 쓴다 | shadcn 기본 hover(`bg-primary/80`)는 글자 대비 3.47 로 미달. 래퍼가 `main-hover`(7.10)로 바꾼다 | `src/components/site/button.tsx` |
| 본문 링크는 평상시에도 밑줄 | `main` 과 `ink` 의 대비가 2.73 이라 색만으로는 링크인지 알 수 없다 (1.4.1) | 래퍼의 `link` variant, 본문 `<a>` |
| 블록(`surface-tint`) 위 강조 글자는 `ink`·`main` | `brand-accent-text` 가 블록 위에서 4.09 | — |
| 포커스는 불투명 `ring` + 2px 두께 | `ring/50` 은 바탕과 섞여 2.04 | `globals.css` `@layer base` |
| 글자 크기는 `text-display-1` ~ `text-caption` 유틸리티 | 스케일 밖 크기를 막는다. `body` 기본값은 `text-body`(16/28) | `globals.css` `@theme` |
| 제목에는 `font-heading` | 붙이지 않으면 `html { font-sans }` 때문에 고운바탕이 보이지 않는다 | 제목 요소 |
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
| `--chart-*` 5개 | 1 `main`(5.17) · 2 `brand-accent`(3.60) · 3 `ink-muted`(7.73) · 4 `line-control`(3.31) · 5 `brand-accent-soft`(2.05). 괄호는 바탕 대비. **5번은 3:1 미달이라 테두리나 직접 라벨을 함께 둔다.** 계열이 셋 이하면 1~3만 쓴다 |
| `--destructive` | 빨강(#E7000B) 대신 `brand-accent-text`(#AA5C0B). shadcn 이 폼 오류(`aria-invalid`)에 쓰므로 비워 둘 수 없다. 오류는 색만으로 알리지 말고 아이콘 + 글자 안내를 함께 둔다 |
| `.dark` 블록 | 다크 팔레트가 없다. **라이트와 같은 값**을 둬서 `.dark` 클래스가 붙어도 화면이 바뀌지 않게 했다(이전에는 shadcn 프리셋의 초록·빨강이 남아 있었다). 다크 모드를 만들 때 이 블록만 바꾼다 |

## 의도된 예외

| 파일 | 사유 |
|---|---|
| `src/app/(frontend)/theme-preview/page.tsx` | 세 팔레트 **비교가 목적**이라 각 후보의 HEX를 직접 씁니다. 토큰을 쓰면 비교가 성립하지 않습니다 |
| `src/app/(frontend)/page.tsx` | `create-next-app` 기본 페이지. 다시 작성할 파일 |
