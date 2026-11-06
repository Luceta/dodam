# 도담 개발 지침 (AI Agent 전용)

## 프로젝트 개요

- 도담정신건강의학과의원 홈페이지. Next.js 16.4.2(App Router, `cacheComponents` 켜짐) + Payload 3.92(Postgres) + Tailwind CSS 4 + shadcn(`@base-ui/react`) + TypeScript.
- 패키지 매니저는 **pnpm**만 쓴다. `npm`·`yarn` 명령 금지.
- 기획 기준 문서는 `docs/PRD.md`, 작업 순서는 `docs/ROADMAP.md`다. 두 문서가 어긋나면 **PRD가 우선**한다.

## 먼저 읽을 문서

| 작업 | 먼저 읽는다 |
| --- | --- |
| Next.js 코드 작성 | `node_modules/next/dist/docs/` 와 `docs/guides/nextjs-16.4.2.md` (`AGENTS.md`: 학습 데이터의 Next.js와 다르다) |
| 컴포넌트 작성 | `docs/guides/component-patterns.md` |
| 색·글자·간격·버튼 | `docs/design-system/README.md`, `accessibility.md`, `tokens.json` |
| 기능·화면 범위 | `docs/PRD.md` |
| 다음에 할 작업 | `docs/ROADMAP.md` (Task 번호 기준) |

- 문서 사이 충돌 시 `component-patterns.md`보다 `nextjs-16.4.2.md`·`design-system/README.md`가 우선한다.
- PRD·ROADMAP에 근거가 없는 값(URL 경로, 기간, 수치 목표 등)은 **임의로 정하지 말고 "미정"으로 둔다**. 이미 확정된 결정은 바꾸지 않는다.

## 디렉터리 구조

| 경로 | 규칙 |
| --- | --- |
| `src/app/(frontend)/` | 공개 사이트. 라우트·레이아웃·`globals.css` |
| `src/app/(frontend)/theme-preview/` | 팔레트 비교용 임시 페이지. 배포 전 처리 여부 **미정**. 새 기능을 여기에 붙이지 않는다 |
| `src/app/(payload)/` | Payload 생성 폴더. **`custom.scss` 외 수정 금지**. 예외: `admin/importMap.js`는 `payload.config.ts`의 `admin.components` 등록에 따라 Payload(개발 서버 자동 생성)가 다시 쓰는 생성 파일이라 그 변경은 커밋한다. 손으로 고치지 않는다(사용자 결정 2026-11-05) |
| `src/components/ui/` | shadcn 원본. **수정 금지** (`shadcn add`가 덮어쓴다) |
| `src/components/site/` | 사이트 공통 컴포넌트·shadcn 보정 래퍼 |
| `src/collections/` | Payload 컬렉션 정의 (`Users.ts`, `Media.ts`) |
| `src/payload.config.ts` | Payload 전체 설정 |
| `src/lib/utils.ts` | `cn()` 등 공용 유틸 |
| `scripts/check-tokens.mjs` | 디자인 토큰 검증 |
| `.claude/hooks/` | 편집·Bash 가드. 우회하지 않는다 |

- 한 경로에서만 쓰는 컴포넌트는 `src/app/(frontend)/<경로>/_components/`에 둔다.
- 경로 별칭은 `@/*` → `src/*`. 상대 경로 `../../` 대신 별칭을 쓴다.

## 코드 규칙

### 언어·명명

- 주석·커밋 메시지·문서: **한국어**. 변수명·함수명: **영어**.
- 주석은 "왜"를 적는다. 근거(대비 수치, WCAG 조항, PRD 번호)가 있으면 함께 남긴다.
- 들여쓰기 2칸. TypeScript 필수.
- 컴포넌트는 `function Name()`으로 선언하고 **파일 끝에서 `export { Name }`** 한다.

### 따옴표·세미콜론 (폴더별로 다르다. 같은 폴더의 기존 파일을 따른다)

| 위치 | 따옴표 | 세미콜론 |
| --- | --- | --- |
| `src/components/**`, `src/lib/**` | 쌍따옴표 | 없음 |
| `src/payload.config.ts`, `src/collections/**` | 홑따옴표 | 없음 |
| 그 외(`src/app/**`, 설정 파일) | 쌍따옴표 | 있음 |

- `printWidth` 80, `trailingComma: all`. 위 규칙은 `.prettierrc.json`이 강제한다.

## 디자인 시스템

- 색은 **시맨틱 토큰만** 쓴다: `bg-background`, `text-foreground`, `bg-primary`, `bg-brand-accent`, `hover:bg-main-hover` 등.
- 금지: `#RRGGBB` 직접 입력, `bg-zinc-*`·`text-gray-*`·`bg-white`·`text-black` 같은 Tailwind 기본 팔레트. (`post-edit-check.sh`가 `.tsx`에서 막는다. `theme-preview`만 예외)
- **`--accent`는 hover 표면이다.** 브랜드 강조색은 `--brand-accent`다. 브랜드 강조에 `accent`를 쓰지 않는다.
- **새 색을 추가하지 않는다.** 기본 세 색(배경·메인·강조)과 파생색만 쓴다.
- 버튼은 `@/components/site/button`만 import한다. `@/components/ui/button` 직접 import 금지.
- shadcn 컴포넌트가 필요하면 `pnpm dlx shadcn add <name>`으로 `components/ui/`에 추가하고, 보정이 필요하면 `components/site/`에 래퍼를 만든다.
- 다크 테마는 기기 설정(`prefers-color-scheme`)을 따른다. 라이트·다크 값을 둘 다 정의한다.
- 360px 폭에서 가로 스크롤이 생기면 안 된다. 터치 대상·포커스 링·대비는 `accessibility.md`를 따른다.

## Next.js 규칙

- 기본은 **서버 컴포넌트**. 상태·이벤트·브라우저 API가 필요한 **작은 부분만** `"use client"`로 분리한다. 레이아웃 전체를 클라이언트로 만들지 않는다.
- `"use client"`는 파일 맨 위, import보다 위에 둔다.
- `cacheComponents`가 켜져 있다. 비캐시 데이터·현재 시각·요청 값은 **`<Suspense>` 안에서만** 읽는다.
- 공개 화면 컴포넌트에서 Payload를 **직접 import하지 않는다.** 콘텐츠는 데이터 공급 함수를 거친다(PRD 13-5).
- 서버 비밀값(`DATABASE_URL`, `PAYLOAD_SECRET`, `BLOB_READ_WRITE_TOKEN`)은 클라이언트 컴포넌트에 쓰지 않는다.
- 새 환경변수는 `.env.example`에 **이름만** 추가한다(값 비움).

## Payload 규칙

- 컬렉션을 추가·수정하면 `src/payload.config.ts`의 `collections`에 등록하고, 작업을 마치기 전에 **`pnpm payload generate:types`와 `pnpm payload generate:importmap`을 실행**한다.
- 접수(초진) 데이터는 REST·GraphQL 자동 경로로 노출되면 안 된다. 접근은 서버 코드(Server Action 포함)만 거치고, 입력 검증·마감 상태·권한을 함수 안에서 다시 검사한다. 삭제 경로를 만들지 않는다. 상세는 PRD 14장·ROADMAP Task 012(접수 보호 기반)·Task 014(접수 로직).
- 입력값과 비밀번호를 로그에 남기지 않는다.
- Payload 기본 화면(로그인·계정 등) 스타일은 `src/app/(payload)/custom.scss`에서만 바꾼다. 우리가 만든 1차 어드민 화면(`src/components/admin/views/*`)은 `src/components/admin/admin.css`(토큰 + Tailwind 유틸리티, preflight 없음, 초기화는 `.dodam-admin` 안만)로 사이트 디자인을 쓴다(확인 필요 41번 결정 2026-11-05).

## 함께 수정해야 하는 파일

| 바꾸는 것 | 같이 바꾼다 |
| --- | --- |
| 색 토큰 값 | `docs/design-system/tokens.json` ↔ `src/app/(frontend)/tokens.css`(globals.css·admin.css 가 불러옴) ↔ `docs/design-system/accessibility.md`(대비 수치). 끝나면 `pnpm check:tokens` |
| Payload 컬렉션·설정 | `src/payload.config.ts`, 생성 타입(`generate:types`), importMap(`generate:importmap`) |
| 환경변수 추가 | `.env.example` |
| PRD 변경 | `docs/ROADMAP.md`의 해당 Task, 의존성 표 |
| ROADMAP 완료 표시 | 저장소에서 **실제로 확인한 것만** 체크한다 |
| 패턴 문서와 코드가 어긋남 | 코드 변경과 같은 커밋에서 `docs/guides/component-patterns.md` 수정 |

## 작업 흐름

1. `docs/ROADMAP.md`에서 작업 Task를 확인하고 PRD 해당 장을 읽는다.
2. 구현한다.
3. 검증: `pnpm lint` → `pnpm format:check` → `pnpm check:tokens` → 필요 시 `pnpm build`.
4. 브랜치에서 커밋한다. **작업 하나가 끝나면 멈추고 다음 지시를 기다린다.** 커밋을 합치거나 나누려면 먼저 제안한다.

### Git

- **`main`에 직접 커밋하지 않는다.** 브랜치 생성 → 커밋 → 푸시 → 병합. `.husky/pre-push`가 `main` 직접 푸시를 막는다.
- `--no-verify`로 훅을 건너뛰지 않는다. 사용자가 해당 푸시에 한해 명시적으로 허락했을 때만 쓴다.
- 커밋 메시지: `<이모지> <타입>: <한국어 설명>` (예: `📝 docs: 개발 로드맵 정리`). 첫 줄 72자 미만, 명령형, 한 커밋에 한 목적.
- 커밋 전 lint-staged가 스테이지된 `ts/tsx/js/mjs/cjs`에 eslint·prettier를 돌린다. 실패하면 고치고 다시 커밋한다.

## AI 판단 기준

- 요청이 PRD·ROADMAP에 근거가 있는가? 없으면 "모름/미정"이라고 밝히고 지어내지 않는다.
- 수정하려는 파일이 `components/ui/`·`(payload)/` 안인가? → 래퍼/설정 파일로 우회한다.
- 색이 필요한가? → 토큰 먼저. 토큰에 없으면 새 색을 만들지 말고 사용자에게 알린다.
- Next.js API가 확실하지 않은가? → 추측하지 말고 `node_modules/next/dist/docs/`에서 확인한다.
- DB를 지우거나 초기화해야 하는가? → 실행하지 않고 사용자에게 맡긴다.

## 금지 사항

- `.env`, `.env.*`(`.env.example` 제외) 읽기·출력·커밋. 변수 이름은 `.env.example`에서 본다.
- `drop table/schema/database`, `truncate`, `payload migrate:fresh|reset|down`, `drizzle-kit push --force` 등 데이터 삭제·초기화 명령.
- `src/components/ui/*`, `src/app/(payload)/*`(`custom.scss` 제외) 직접 수정.
- 하드코딩 색, `accent`를 브랜드 강조색으로 사용.
- 클라이언트 컴포넌트에서 서버 비밀값 사용.
- `main` 직접 커밋·푸시, 훅 우회.
- 커밋 메시지·PR 설명에 AI 서명 문구를 임의로 추가하는 것 (사용자 지시가 우선).

### 예시

```tsx
// 허용
<Button className="bg-brand-accent text-foreground">상담 예약</Button>

// 금지
import { Button } from "@/components/ui/button" // ui 직접 import
<div className="bg-zinc-100 text-[#333333]">…</div> // 하드코딩 색
```
