# 컴포넌트 패턴 가이드

이 문서는 **Next.js 16.4.6 + React 19** 환경에서 이 프로젝트의 컴포넌트를 작성하는 패턴을 정리한다.

- **기준 버전**: Next.js 16.4.6(2026-11-17 기준 npm `latest`, 2026-11-09 배포)의 공식 문서(`next` 패키지의 `dist/docs/`, nextjs.org/docs와 같은 내용). 저장소에 설치된 16.4.2에도 이 문서가 쓰는 API(`io()`, `use(browser())`, Proxy 등)는 모두 있다.
- **16.4.2 → 16.4.6 공식 문서에서 바뀐 점**: 3.4절(`io()` 권장), 3.5절(Proxy와 캐시 지시어, 호스팅 캐시), 2.1절(URL은 이벤트 핸들러에서 `window.location`), 6.2절(E2E 선택자), 9장(Cache Components의 404 상태 코드, `not-found.js`)에 반영했다.

- **프레임워크 규칙의 근거**: [`nextjs-16.4.2.md`](./nextjs-16.4.2.md). 각 절에 해당 절 번호를 `(규칙 N.N)`으로 적었다.
- **프로젝트 규칙의 근거**: 색·글자·간격·버튼 규칙은 `docs/design-system/README.md`, 수정 금지 경로는 `.claude/hooks/pre-edit-guard.sh`를 따른다.
- **우선순위**: 이 문서와 위 문서가 다르면 위 문서가 우선이다.
- 예시의 함수 이름(`getHospitalInfo` 등)과 파일 위치는 설명용이다. 실제 이름과 위치는 구현할 때 정한다.

---

## 0. 이 프로젝트에서 먼저 알아야 할 것

| 항목 | 현재 상태 | 컴포넌트 작성에 미치는 영향 |
| --- | --- | --- |
| `cacheComponents` | 켜짐 | 비캐시 데이터·현재 시각은 `<Suspense>` 안에서만 읽는다(3장) |
| `partialPrefetching` | 꺼짐 (2026-10-29 변경, 규칙 5.7) | `<Link>`의 경로별 App Shell 프리페치는 하지 않는다 |
| React Compiler | 꺼짐 | 자동 메모이제이션 없음(7.1절) |
| 버튼 | `@/components/site/button`만 사용 | `@/components/ui/button` 직접 import 금지 |
| 공개 화면 데이터 | 데이터 공급 계층을 거침 | 화면 컴포넌트에서 Payload를 직접 import하지 않는다 |

---

## 1. 파일 작성 규칙

### 1.1 선언과 export

컴포넌트는 `function Name()`으로 선언하고 **파일 끝에서** `export { Name }` 한다(`components/site/button.tsx` 패턴).

```tsx
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

function SectionTitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cn("font-heading text-heading", className)} {...props} />
}

export { SectionTitle }
```

- 따옴표·세미콜론은 **같은 폴더의 기존 파일을 따른다**(`components/site/*`는 쌍따옴표·세미콜론 없음).
- 경로는 별칭 `@/*`(→ `src/*`)를 쓴다.
- 주석은 한국어로 "왜"를 적는다. 대비 수치·WCAG 조항 같은 근거가 있으면 남긴다.

### 1.2 폴더

| 위치 | 용도 |
| --- | --- |
| `src/components/ui/` | shadcn이 생성·덮어쓰는 원본. **직접 고치지 않는다** |
| `src/components/site/` | 디자인 시스템 보정 래퍼와 사이트 공통 컴포넌트 |
| `src/app/(frontend)/**/_components/` | 한 경로에서만 쓰는 컴포넌트(선택). `_` 폴더는 라우팅에서 빠진다(규칙 2.3) |
| `src/components/admin/` | 1차 어드민 화면 컴포넌트(초진접수 조회·상세). 경로 없이 두고 Task 016에서 Payload 커스텀 뷰에 넣는다. (payload)에는 `globals.css`가 없어 클래스 적용 방법은 확인 필요 41번 |

- `app` 안에 둔 일반 파일은 `page`/`route`가 아니면 공개되지 않는다(규칙 2.3).

---

## 2. 서버 컴포넌트와 클라이언트 컴포넌트

### 2.1 기본은 서버 컴포넌트 (규칙 4.1)

`"use client"`가 없으면 서버 컴포넌트다. 데이터 조회, 비밀값 사용, 정적 표시는 서버 컴포넌트에서 한다.

클라이언트 컴포넌트가 필요한 경우만 `"use client"`를 붙인다.

- 상태와 이벤트 핸들러(`useState`, `onClick`)
- `useEffect`, `useLayoutEffect`
- 브라우저 API(`window`, `localStorage`)
- 클라이언트 훅(`usePathname`, `useSearchParams`, `useLinkStatus`)

- 현재 주소가 **이벤트 핸들러 안에서만** 필요하면 `usePathname`·`useSearchParams`를 쓰지 말고 핸들러 안에서 `window.location`을 읽는다. 두 훅은 프리렌더링에 영향을 준다(`linking-and-navigating.md`, 16.4.6).
- 첫 브라우저 렌더가 서버 HTML과 달라야 하는 클라이언트 컴포넌트만 `use(browser())`(React 19.3)를 쓴다. 브라우저 API에 기대는 서드파티는 `next/dynamic`의 `ssr: false`로 불러온다(`single-page-applications.md`).

### 2.2 경계는 작게 (규칙 4.2)

- `"use client"`는 **파일 맨 위, import보다 위**에 둔다.
- 이 파일이 import하는 모듈과 직접 렌더링하는 컴포넌트는 모두 클라이언트 번들에 들어간다. 하위 파일마다 다시 붙일 필요는 없다.
- 레이아웃 전체를 클라이언트로 만들지 말고, **상호작용하는 작은 부분만** 클라이언트 컴포넌트로 분리한다.

```tsx
// src/components/site/site-header.tsx — 서버 컴포넌트
import Link from "next/link"

import { MainNav } from "@/components/site/main-nav"

function SiteHeader() {
  return (
    <header className="border-b border-border bg-background">
      <Link href="/" className="font-heading text-heading">도담정신건강의학과</Link>
      {/* 활성 메뉴 표시에 usePathname 이 필요한 부분만 클라이언트 */}
      <MainNav />
    </header>
  )
}

export { SiteHeader }
```

```tsx
// src/components/site/main-nav.tsx — 클라이언트 컴포넌트
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

// 레이아웃은 이동해도 다시 렌더링되지 않아 현재 경로를 알 수 없다(규칙 3).
// 그래서 활성 표시는 클라이언트 훅으로 한다.
function MainNav() {
  const pathname = usePathname()
  // 메뉴 항목은 경로 상수 파일에서 가져온다
  return <nav>{/* … */}</nav>
}

export { MainNav }
```

### 2.3 서버 컴포넌트를 클라이언트 컴포넌트 안에 넣기 (규칙 4.2)

`children` 등 prop으로 넘긴 서버 컴포넌트는 서버에서 렌더링된 결과만 전달된다. 클라이언트 번들에 들어가지 않는다.

```tsx
// 서버 컴포넌트에서
<Collapsible>
  {/* ClinicHours 는 서버 컴포넌트로 남는다 */}
  <ClinicHours />
</Collapsible>
```

### 2.4 props는 직렬화 가능해야 한다 (규칙 4.2)

서버 → 클라이언트로 넘기는 props에 **함수, 클래스 인스턴스, Symbol**을 넣지 않는다. 예외는 Server Action(`"use server"` 함수)이다.

```tsx
// ❌ 서버 컴포넌트에서 일반 함수를 클라이언트 컴포넌트에 넘김
<PhoneButton onCall={() => log()} />

// ✅ 값만 넘기고, 동작은 클라이언트 컴포넌트 안에서 정의
<PhoneButton phone={info.phone} />
```

### 2.5 Context Provider (규칙 4.3)

- 서버 컴포넌트는 Context를 쓸 수 없다. Provider를 클라이언트 컴포넌트로 만들고 `children`을 받는다.
- Provider는 **가능한 깊은 곳**에서 `{children}`만 감싼다. `<html>` 전체를 감싸지 않는다.

### 2.6 서버 전용 코드 보호 (규칙 4.5)

- 서버 전용 모듈(DB 조회, 비밀값 사용)에는 `import "server-only"`를 넣는다. 클라이언트에서 import하면 빌드 에러가 난다.
- 클라이언트 컴포넌트에 `DATABASE_URL`·`PAYLOAD_SECRET`·사진 저장소 열쇠(`S3_ACCESS_KEY_ID`·`S3_SECRET_ACCESS_KEY`)를 쓰지 않는다(훅이 차단).

### 2.7 서드파티 컴포넌트 (규칙 4.4)

`"use client"`가 없는데 상태를 쓰는 라이브러리 컴포넌트(캐러셀 등)는 클라이언트 래퍼 파일에서 다시 export한 뒤 쓴다.

---

## 3. 데이터를 읽는 컴포넌트 (Cache Components)

### 3.1 핵심 규칙 (규칙 5.3)

비캐시 데이터나 런타임 API(`cookies()`, `headers()`, `searchParams`, `params`)를 읽는 컴포넌트는 **둘 중 하나**여야 한다. 아니면 개발 오버레이에 blocking-route 경고가 뜨고 빌드에서 막힌다.

1. `"use cache"`로 캐시한다 → 정적 셸에 포함된다.
2. `<Suspense>`로 감싼다 → fallback이 정적 셸에 들어가고 내용은 요청 시 스트리밍된다.

### 3.2 `<Suspense>`는 데이터 가까이에 (규칙 6)

페이지 전체가 아니라 **데이터를 읽는 컴포넌트만** 감싼다. 나머지는 정적 셸로 즉시 보인다.

```tsx
// page.tsx
import { Suspense } from "react"

function Page() {
  return (
    <>
      <h1 className="font-heading text-display-1">진료 안내</h1>
      {/* 정적 부분은 바로 보이고, 데이터 부분만 기다린다 */}
      <Suspense fallback={<HoursSkeleton />}>
        <ClinicHours />
      </Suspense>
    </>
  )
}

export default Page
```

> 페이지·레이아웃 파일은 Next.js 규칙상 **default export**가 필요하다. 1.1절의 named export 규칙은 일반 컴포넌트 파일에 적용한다.

### 3.3 레이아웃에서 데이터를 읽을 때 (규칙 6)

`loading.tsx`는 레이아웃 **아래**에 있어서 레이아웃 자체의 데이터 대기를 감싸 주지 못한다. 레이아웃(머리말·꼬리말)에서 데이터를 읽으면 **그 컴포넌트를 직접 `<Suspense>`로 감싼다.**

```tsx
// (frontend)/layout.tsx 안
<Suspense fallback={<FooterFallback />}>
  {/* 꼬리말의 진료 시간은 병원 정보 데이터에서 읽는다 */}
  <SiteFooter />
</Suspense>
```

### 3.4 현재 시각이 필요한 컴포넌트 (규칙 5.4)

공지 게시일·팝업 노출 기간처럼 **접속 시점** 기준 계산은 `new Date()` 전에 `await io()`를 호출하고 `<Suspense>`로 감싼다. 공식 문서는 Cache Components에서 `io()`를 권한다(`io.md`, `connection.md`).

```tsx
import { io } from "next/cache"

async function ClinicStatusBadge() {
  // 정적 셸에 넣지 않고 요청 때 계산하게 한다
  await io()
  const status = getClinicStatus(new Date(), await getHospitalInfo())
  return <StatusLabel status={status} />
}
```

- `io()`는 `"use cache"` 범위 안에서는 바로 끝나므로, 캐시하는 코드와 캐시하지 않는 코드 양쪽에서 쓸 수 있다. `connection()`은 캐시 범위 안에서 부르면 오류가 난다.
- 캐시 범위 밖에서는 둘이 같다. 뒤의 코드는 빌드 때나 프리페치 때의 프리렌더에서 빠진다.
- `connection()`(`next/server`)은 **실제 사용자 요청이 올 때까지** 렌더링을 기다려야 할 때만 쓴다. 이때도 `<Suspense>`(또는 `loading.js`) 안에 둔다.

- **`export const dynamic = "force-dynamic"`은 쓸 수 없다.** Cache Components에서 제거된 설정이다(규칙 5.2).
- 상태 계산 자체는 순수 함수(`getClinicStatus(now, info)`)로 두고 컴포넌트는 결과만 그린다.

### 3.5 공유 데이터 캐시 (규칙 5.5, 5.6)

여러 화면이 같은 데이터를 읽으면 **데이터 함수 쪽에** `"use cache"`를 둔다.

```ts
import { cacheLife, cacheTag } from "next/cache"

export async function getHospitalInfo() {
  "use cache"
  cacheLife("max")
  cacheTag("hospital-info")
  // 데이터 공급 계층 내부 구현
}
```

- 캐시 함수는 반드시 `async`. `cacheLife`를 함께 쓴다.
- 캐시 함수 **안에서** `cookies()`·`headers()`·`searchParams`를 읽지 않는다. 바깥에서 읽어 **값을 인자로** 넘긴다.
- 인자·반환값은 직렬화 가능해야 한다.
- 캐시 함수 안에서 `new Date()`로 현재 상태를 계산하면 **모두에게 같은 값이 재사용된다.** 현재 시각 계산은 캐시 바깥(3.4절)에서 한다.
- 파일 맨 위에 `"use cache"`를 둔 파일은 **export한 함수만** 클라이언트 컴포넌트가 import할 수 있다. 상수·객체 export는 빠져서 import하면 빌드가 실패한다. 공유 값은 지시어 없는 파일로 옮긴다. 캐시 함수는 클라이언트에서 직접 부르기보다 서버에서 불러 결과를 props로 넘긴다(`use-cache.md`, 16.4.6).
- Proxy(`proxy.ts`)는 지시어를 처리하지 않는다. Proxy에서 import한 캐시 함수는 보통 함수로 돌고, 그 안의 `cacheLife`·`cacheTag`는 오류를 낸다. `"use server"`도 Proxy에서는 효과가 없다(`use-cache.md`·`use-server.md`, 16.4.6).
- 호스팅에 따라 요청 때 계산한 `"use cache"` 결과를 저장하지 않는 곳이 있다. 프리렌더 때 계산한 값은 다시 쓰인다. 배포 플랫폼의 런타임 캐시 동작을 확인하고, 부족하면 `"use cache: remote"`를 검토한다(`use-cache.md`, 16.4.6).

### 3.6 데이터 공급 계층

- 화면 컴포넌트는 Payload를 import하지 않는다. 데이터 공급 함수만 부른다.
- 1차 구현은 `src/lib/content/queries.ts`(코드 데이터 조회, Task 009)이고, 2차에 함수 안쪽만 Payload 조회로 바꾼다. 컴포넌트 코드는 그대로 둔다.
- 전화번호·주소는 데이터를 못 읽어도 보여야 한다. 대체 값 순서는 데이터 공급 계층을 만들 때 정한다.

### 3.7 한 요청 안의 중복 조회 (규칙 6, 9)

`fetch`가 아닌 조회를 페이지와 `generateMetadata`가 함께 쓰면 `React.cache`로 감싸 한 번만 조회한다. `React.cache`는 **요청 하나 안에서만** 공유된다.

### 3.8 클라이언트 컴포넌트에 데이터 넘기기 (규칙 6)

`useEffect`로 데이터를 가져오지 말고, 서버에서 조회한다.

- 값이 준비되어 있으면 → props로 넘긴다.
- 기다리지 않고 바로 보여 주고 싶으면 → Promise를 prop으로 넘기고 클라이언트에서 `use()`로 읽는다(`<Suspense>` 필요).

```tsx
// 서버 컴포넌트
function Page() {
  const photos = getHomeCarousel() // await 하지 않고 Promise 그대로 넘김
  return (
    <Suspense fallback={<CarouselSkeleton />}>
      <PhotoCarousel photos={photos} />
    </Suspense>
  )
}
```

```tsx
// 클라이언트 컴포넌트
"use client"

import { use } from "react"

function PhotoCarousel({ photos }: { photos: Promise<CarouselPhoto[]> }) {
  const items = use(photos)
  // 슬라이드 상태 관리…
}

export { PhotoCarousel }
```

---

## 4. 페이지·레이아웃 props (규칙 3)

- `params`, `searchParams`는 **Promise**다. 반드시 `await`(서버) 또는 `use()`(클라이언트)로 읽는다. 16에서 동기 접근은 제거되었다.
- 타입은 전역 헬퍼 `PageProps<"/경로">`, `LayoutProps<"/경로">`를 쓴다(import 불필요).
- 레이아웃은 `searchParams`와 현재 경로를 받을 수 없다 → 페이지 prop이나 클라이언트 훅을 쓴다.
- 레이아웃에서 `params`를 맨 위에서 `await`하지 말고, Promise를 아래로 넘겨 필요한 컴포넌트에서 `await`한다. 정적 셸이 커진다(규칙 6).

```tsx
async function Page(props: PageProps<"/staff/[slug]">) {
  const { slug } = await props.params
  return <StaffProfile slug={slug} />
}

export default Page
```

---

## 5. 폼과 Server Actions (규칙 7, 8.1)

- Server Action은 `"use server"` 파일에 정의하고 클라이언트 컴포넌트에서 import한다. **클라이언트 컴포넌트 안에서 정의할 수 없다.**
- 직접 POST로도 호출될 수 있으므로 **함수마다 인증·권한을 확인한다.**
- 예상 가능한 실패(검증 오류)는 throw하지 말고 **반환값**으로 돌려주고, `useActionState`로 표시한다.
- `redirect()` 뒤 코드는 실행되지 않는다. 재검증은 그 전에 한다.
- 재검증: `revalidateTag(tag, "max")`가 권장값이다(오래된 내용을 보이며 뒤에서 새로 받는다). 두 번째 인자를 빼는 형태는 deprecated다.
  - Server Action에서 바꾼 내용을 바로 보여야 하면 `updateTag(tag)`를 쓴다.
  - `updateTag`를 쓸 수 없는 곳(Route Handler 등)에서 바로 지워야 하면 `revalidateTag(tag, { expire: 0 })`를 쓴다. 다음 요청은 새로 받을 때까지 기다린다(`revalidateTag.md`).

```tsx
"use client"

import { useActionState } from "react"

import { Button } from "@/components/site/button"

function ContactForm() {
  const [state, formAction, isPending] = useActionState(submitAction, { message: "" })

  return (
    <form action={formAction}>
      <input name="name" required className="border border-input" />
      <Button type="submit" disabled={isPending}>
        {isPending ? "보내는 중…" : "보내기"}
      </Button>
      {state.message && <p role="status" className="text-body">{state.message}</p>}
    </form>
  )
}

export { ContactForm }
```

> 공개 화면에 폼이 필요한지는 사용자에게 확인한다. 관리자 편집은 Payload 관리자 화면이 담당한다.

---

## 6. 화면 상태 유지 (Activity) (규칙 5.9)

Cache Components가 켜져 있으면 다른 경로로 이동해도 이전 화면을 언마운트하지 않고 **숨긴다**(최근 3개 경로까지). 돌아오면 상태가 그대로 남아 있다.

### 6.1 닫혀야 하는 UI는 직접 닫는다

모바일 메뉴·드롭다운처럼 **일시적으로 열린 UI**는 돌아왔을 때 열려 있으면 안 된다. 숨겨질 때 닫는다.

```tsx
"use client"

import { useLayoutEffect, useState } from "react"

function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false)

  // 화면이 숨겨질 때(다른 경로로 이동) 메뉴를 닫는다.
  // useLayoutEffect 라서 숨겨지기 전에 동기로 실행되어 깜빡임이 없다.
  useLayoutEffect(() => {
    return () => setIsOpen(false)
  }, [])

  // …
}

export { MobileMenu }
```

- 링크를 누르는 즉시 닫으려면 `<Link onNavigate={...}>`를 함께 쓴다.

### 6.2 그 밖의 주의

- **Effect는 숨길 때 정리되고 다시 보일 때 재실행된다.** 첫 마운트만 구분하려면 ref를 쓴다.
- **캐러셀 자동 넘김 타이머**는 Effect 정리 함수에서 반드시 해제한다. 숨겨진 동안 멈춘다.
- `<video>`, `<audio>`는 `display: none`이어도 재생이 멈추지 않는다. `useLayoutEffect` 정리에서 `pause()`한다.
- **E2E 테스트**: 숨겨진 화면도 DOM에 남아 있다. Playwright의 `getByRole`은 숨겨진 요소를 기본으로 빼지만, `getByLabel`·`getByPlaceholder`·`.locator()`는 숨겨진 요소도 찾는다. 이런 선택자는 `.filter({ visible: true })`로 보이는 것만 고른다. 보이는 요소와 숨겨진 요소가 함께 맞으면 Playwright는 strict mode 위반으로 실패한다(16.4.6).

출처: `node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`

---

## 7. 성능 패턴

### 7.1 메모이제이션

React Compiler가 꺼져 있으므로 자동 메모이제이션은 없다. 다만 **측정 없이 `memo`·`useMemo`·`useCallback`을 붙이지 않는다.** 서버 컴포넌트는 리렌더링이 없으므로 대상이 아니다.

### 7.2 지연 로딩 (Lazy Loading)

- 서버 컴포넌트는 자동으로 코드 분할된다. 지연 로딩은 **클라이언트 컴포넌트**에 쓴다.
- `next/dynamic` 또는 `React.lazy()` + `<Suspense>`를 쓴다.
- `ssr: false`는 **클라이언트 컴포넌트 안에서만** 쓸 수 있다. 서버 컴포넌트에서 쓰면 에러다.
- `dynamic()`은 모듈 최상위에서 호출하고, `import()` 경로는 변수가 아닌 문자열로 쓴다.

```tsx
"use client"

import dynamic from "next/dynamic"

// 지도는 브라우저 API에 의존하고 무거우므로 필요할 때만 불러온다
const MapView = dynamic(() => import("./map-view"), { ssr: false })
```

출처: `node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md`

### 7.3 이미지·폰트 (규칙 12)

- 사진은 `next/image`를 쓴다. 정적 import하면 `width`/`height`가 자동으로 정해진다.
- 원격 이미지(Supabase Storage 등)는 `width`, `height`를 직접 넣고 `images.remotePatterns`에 등록한다.
- 모든 이미지에 `alt`를 둔다(`Media.alt` 필수).
- 폰트는 루트 레이아웃의 `next/font` 설정을 쓴다. 컴포넌트에서 새로 불러오지 않는다.

### 7.4 링크 (규칙 11)

- 내부 이동은 `next/link`의 `<Link>`를 쓴다. `<a href>`로 내부 이동하지 않는다.
- 이동이 느릴 때 즉시 표시가 필요하면 `useLinkStatus`를 쓴다. 메뉴 이동 시 **전체 화면을 덮는 로딩 표시는 금지**다.
- 하단 고정 바 때문에 이동 후 내용이 가려지면 CSS `scroll-padding-top`/`scroll-padding-bottom`으로 보정한다.

### 7.5 큰 목록

현재 MVP 범위에는 가상화가 필요한 큰 목록이 없다. 가상화 라이브러리는 설치되어 있지 않으며, 필요해지면 먼저 사용자에게 확인한다.

---

## 8. Props 설계 패턴

### 8.1 HTML 속성 확장

기본 요소를 감싸는 컴포넌트는 `ComponentProps<"요소">`를 확장하고 `className`을 `cn()`으로 합친다.

```tsx
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

function Panel({ className, ...props }: ComponentProps<"section">) {
  // 흰 카드에는 반드시 테두리. 그림자 금지(디자인 시스템)
  return <section className={cn("rounded-md border border-border bg-card p-6", className)} {...props} />
}

export { Panel }
```

### 8.2 변형 (Variants) — CVA

변형이 여러 개면 `class-variance-authority`로 정의한다. 클래스는 **시맨틱 토큰과 허용된 글자·간격 스케일만** 쓴다.

```tsx
import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

const noticeVariants = cva("rounded-md border p-4 text-body", {
  variants: {
    tone: {
      default: "border-border bg-card text-foreground",
      soft: "border-border bg-brand-accent-soft text-foreground",
    },
  },
  defaultVariants: { tone: "default" },
})

function Notice({
  className,
  tone,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof noticeVariants>) {
  return <div className={cn(noticeVariants({ tone }), className)} {...props} />
}

export { Notice }
```

### 8.3 shadcn 컴포넌트 보정

`components/ui/*`를 고치지 말고 `components/site/`에 래퍼를 만든다. 보정 이유(대비 수치 등)를 주석으로 남긴다. 예: `components/site/button.tsx`.

- **클래스 병합 주의**: `@/lib/utils`의 `cn`은 디자인 시스템 글자 크기(`text-body`·`text-label` 등)를 `font-size` 묶음으로 알고 있어 `text-sm`과 겹치면 뒤의 것만 남긴다. 그런데 `components/ui/*`는 `"cn"` 패키지를 직접 import해서 이 설정을 쓰지 않는다. 래퍼가 넘긴 `text-body`와 원본의 `text-sm`·`md:text-sm`이 둘 다 남아 CSS 순서로 결과가 정해진다. 원본 안의 글자 크기를 덮어써야 하면 important(`text-body!`)로 고정하거나(`site/input.tsx`), 프리미티브를 직접 쓴다(`site/dialog.tsx`의 제목·설명). 사례: `site/button.tsx`는 `text-label`을 그냥 넘기면 원본 병합기가 글자 색으로 오인해 `text-primary-foreground`를 지워 버튼 글자가 짙은 색(대비 3.01)이 됐다. `text-label!`로 고쳤다.
- **색 대비 규칙(새 팔레트)**: `main`(`#5D7360`) 글자는 바탕·카드 위에서만 쓴다(라이트 4.68·5.14). 스톤 블록(`bg-secondary`·`bg-muted`·`bg-accent`) 위에서는 라이트 4.25·다크 4.00이라 미달이므로 `text-foreground`를 쓴다. `brand-accent-text`도 스톤 블록 위 4.09로 미달이다. 새 화면을 만들면 라이트·다크 모두 글자 대비를 측정해 4.5(큰 글자 3) 미만이 없는지 확인한다.
- **포커스**: shadcn 원본은 `outline-none` + 반투명 `ring-ring/50`이라 대비가 부족하다. 래퍼에서 불투명 `focus-visible:ring-2 focus-visible:ring-ring`으로 바꾼다. `ring-0`으로 끄면 포커스 표시가 사라진다.
- 현재 래퍼: `button`, `input`(Input·Textarea, 44px·16px), `checkbox`(누르는 영역 44px), `accordion`(+/− 트리거, 44px), `dialog`(오버레이 없음, PRD 6-5). 표는 shadcn Table 대신 `list-table`(순수 `<table>`).

### 8.4 컴포지션

여러 부분으로 나뉘는 UI는 `children`과 작은 하위 컴포넌트로 조합한다. 상속은 쓰지 않는다.

```tsx
<Panel>
  <SectionTitle>오늘 진료</SectionTitle>
  <ClinicHours />
</Panel>
```

### 8.5 상태 표시 — 색 + 글자 (`docs/design-system/README.md`)

진료·접수 상태는 **색 점과 글자 라벨을 함께** 표시한다. 색만으로 구분하지 않는다.

```tsx
import { StatusIndicator } from "@/components/site/status-indicator"

// tone 은 상태 토큰 별칭 3개(tokens.json status-open·break·closed)를 기존 클래스로 그린다.
//   open → bg-primary(main) · break → bg-brand-accent · closed → bg-muted-foreground(ink-muted)
// 접수 상태·진료 요일 표·관리자 중복 의심이 tone 을 고른다(호출하는 쪽에서 정한다).
<StatusIndicator tone="closed">지금은 접수 마감</StatusIndicator>
```

---

## 9. 에러·404 컴포넌트 (규칙 8)

- `error.tsx`, `global-error.tsx`는 클라이언트 컴포넌트다(에러 경계).
- `global-error.tsx`는 루트 레이아웃을 대체하므로 `<html>`, `<body>`를 직접 포함한다. 클라이언트 컴포넌트라 `metadata`를 export할 수 없으며, 제목은 React `<title>` 요소로 넣는다.
- 에러 경계는 **이벤트 핸들러·비동기 코드의 에러를 잡지 않는다.** 직접 잡아 상태로 표시한다.
- 컴포넌트 단위 에러 경계가 필요하면 `catchError`(`next/error`)를 쓴다.
- `not-found.tsx`는 props를 받지 않는다. 기본은 서버 컴포넌트다.
- `not-found.js`는 404일 때만이 아니라 그 세그먼트 아래 **모든 경로와 함께** 보내지고, import한 클라이언트 컴포넌트도 그 페이지들에서 불러온다. 루트 `not-found.js`는 앱의 모든 페이지에 붙으므로 서버 컴포넌트와 `<Link>`로 만들고 상호작용 UI는 넣지 않는다(`not-found.md`, 16.4.6).
- **상태 코드**: `notFound()`는 응답이 시작되기 전(프리렌더 포함)에 돌아야 404를 돌려준다. Cache Components에서는 정적 셸을 먼저 보내며 응답이 200으로 시작한다. 셸이 비어 있거나 `instant = false`여도 같다. 그래서 페이지 안의 요청 시점 검사에서 부른 `notFound()`는 not-found 화면과 `noindex`만 붙이고 상태는 200이다. 요청 시점에 진짜 404가 필요하면 Proxy에서 판단한다(`streaming.md`·`loading.md`·`not-found.md`, 16.4.6).
- 루트 레이아웃이 `(frontend)`, `(payload)` 두 개다. 404에 공통 머리말·꼬리말을 붙이는 방식은 아직 정하지 않았다(`global-not-found.js`는 레이아웃을 거치지 않으므로 CSS·폰트를 직접 import해야 한다).

---

## 10. 메타데이터 (규칙 9)

- `metadata`·`generateMetadata`·`viewport`는 **서버 컴포넌트(page·layout)에서만** export한다. 클라이언트 컴포넌트에 두지 않는다.
- `<head>`, `<title>`, `<meta>`를 JSX로 직접 쓰지 않는다(예외: `global-error.tsx`, 9장).
- `themeColor` 같은 viewport 값은 `viewport` 객체로 export한다. 요청 정보에 의존하지 않으면 정적 객체로 둔다.

---

## 11. 접근성

- 의미에 맞는 HTML 요소를 쓴다(`<nav>`, `<header>`, `<main>`, `<button>`). 클릭 가능한 `<div>`를 만들지 않는다.
- 장식용 아이콘은 `aria-hidden`. 아이콘만 있는 버튼에는 `aria-label`.
- 상태 변화 안내는 `role="status"`.
- 라벨·`aria-labelledby`·`aria-describedby`로 잇는 id는 컴포넌트 안에서 `useId()`로 만든다(서버 컴포넌트에서도 쓸 수 있다). 같은 컴포넌트를 한 화면에 여러 벌 그리는 검토 페이지(`/dev/screen-states`)에서 id가 겹치지 않는다. 예: `intake/_components/intake-form.tsx`·`intake-board.tsx`
- 폭 360px에서 가로 스크롤이 없어야 한다. 360×640 첫 화면에 접수 상태가 보여야 한다.
- 링크는 색만으로 구분하지 않는다(밑줄 유지, `components/site/button.tsx`의 `link` 보정 참고).

---

## 12. 안티패턴

| ❌ 하지 말 것 | ✅ 대신 | 근거 |
| --- | --- | --- |
| `params.id`처럼 동기로 읽기 | `const { id } = await props.params` | 규칙 1.2 |
| `export const dynamic = "force-dynamic"` | `<Suspense>` + `io()`(실제 요청까지 기다려야 하면 `connection()`) | 규칙 5.2, 3.4절 |
| 이벤트 핸들러에서만 쓰는 주소를 `usePathname`·`useSearchParams`로 읽기 | 핸들러 안에서 `window.location` | 2.1절 |
| Proxy에서 캐시 함수·`cacheTag` 호출 | Proxy 밖에서 캐시하거나 보통 함수로 | 3.5절 |
| `<Suspense>` 밖에서 비캐시 데이터 `await` | 데이터 컴포넌트를 `<Suspense>`로 감싸기 | 규칙 5.3 |
| `"use cache"` 함수 안에서 `cookies()`·`new Date()` | 바깥에서 읽어 인자로 전달, 시각 계산은 캐시 밖 | 규칙 5.5 |
| `useEffect`로 데이터 가져오기 | 서버 조회 후 props 또는 Promise + `use()` | 규칙 6 |
| 레이아웃 전체에 `"use client"` | 상호작용 부분만 분리 | 규칙 4.2 |
| 서버 → 클라이언트로 일반 함수 prop 전달 | 값만 전달, Server Action은 예외 | 규칙 4.2 |
| 화면 컴포넌트에서 Payload import | 데이터 공급 함수 호출 | 3.6절 |
| `@/components/ui/button` 직접 사용 | `@/components/site/button` | 디자인 시스템 README |
| `bg-green-500`, `#RRGGBB`, `shadow-*`, `text-sm` | 시맨틱 토큰·허용 스케일 | 디자인 시스템 README |
| 상태를 색만으로 표시 | 색 점 + 글자 라벨 | 디자인 시스템 README |
| 열린 드롭다운·메뉴를 그대로 두기 | 숨겨질 때 `useLayoutEffect` 정리로 닫기 | 6.1절 |
| 클라이언트 컴포넌트에 비밀 환경변수 | 서버에서만 사용, `server-only` | 규칙 4.5, 13 |
| 측정 없이 `memo`·`useCallback` 남발 | 필요할 때만 | 7.1절 |

---

## 13. 컴포넌트 작성 체크리스트

### 서버/클라이언트

- [ ] 서버 컴포넌트로 충분한가? `"use client"`는 꼭 필요한 파일에만 있는가
- [ ] 서버 → 클라이언트 props가 직렬화 가능한가
- [ ] 클라이언트 컴포넌트에 비밀값·Payload import가 없는가

### 데이터

- [ ] 비캐시 데이터·현재 시각을 읽는 컴포넌트가 `<Suspense>` 안에 있는가
- [ ] 레이아웃에서 읽는 데이터는 따로 `<Suspense>`로 감쌌는가
- [ ] `params`·`searchParams`를 `await`/`use()`로 읽는가
- [ ] 화면은 데이터 공급 함수만 호출하는가
- [ ] 개인정보를 보여 주는 화면과 관리자 커스텀 뷰를 `RefreshWhenRemembered`(`hideUntilFresh`)로 감쌌는가. 브라우저 뒤로 가기는 이전 화면을 그대로 다시 보여 주므로, 감싸지 않으면 권한이 끝난 뒤에도 옛 내용이 보인다(`src/components/site/refresh-when-remembered.tsx`, `stamp`는 `renderStamp()`)
- [ ] 화면을 브라우저가 기억하게 할 때 전역 `staleTimes`나 문서에 없는 설정(`unstable_dynamicStaleTime`)을 쓰지 않았는가. 문서에 있는 페이지 단위 방법만 쓴다(초진 접수 게시판 `intake/page.tsx`가 본보기): ① 그 화면의 데이터 함수에 `"use cache: private"` + `cacheLife({ stale })` ② 페이지에 `export const prefetch = "partial"` ③ 기억한 화면이 다시 뜨면 클라이언트 컴포넌트가 Server Action 으로 내용만 다시 받아 바꾼다(`fresh-intake-board.tsx`. `router.refresh`와 `updateTag`는 기억한 화면을 지워 다음 방문에 다시 기다리게 하므로 평소에는 쓰지 않는다). 근거: `use-cache-private.md`, `cacheLife.md`, `route-segment-config/prefetch.md`. 개인정보·관리자 화면은 기억시키지 않는다

### 상태 유지

- [ ] 드롭다운·모바일 메뉴가 다른 경로로 갔다 오면 닫혀 있는가
- [ ] 타이머·구독·미디어를 정리 함수에서 해제하는가

### 디자인 시스템

- [ ] 시맨틱 토큰 클래스만 쓰는가(하드코딩 색·기본 팔레트·`shadow-*` 없음)
- [ ] 글자 크기·간격·모서리가 허용 스케일 안인가
- [ ] 버튼은 `@/components/site/button`인가
- [ ] 상태 표시는 색 점 + 글자인가

### 접근성

- [ ] 의미에 맞는 HTML 요소, 필요한 ARIA 속성
- [ ] 키보드로 조작 가능한가
- [ ] 360px 폭에서 가로 스크롤이 없는가

### 코드 품질

- [ ] `function Name()` 선언 + 파일 끝 `export { Name }`(page·layout 등 특수 파일은 default export)
- [ ] 주석은 한국어로 "왜"를 적었는가
- [ ] `pnpm lint`, `pnpm build` 통과
