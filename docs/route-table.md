# 1차 라우트 표

Task 002-1 산출물. PRD 4장(메뉴 구조)·11장(1차 화면별 상세)을 기준으로 정리한다.

> **상태: 사용자 승인 반영(2026-10-29).** PRD에는 실제 URL 경로가 없어 이 Task에서 정했다. 승인 후 `/doctors` 목록 경로가 추가되었다(REST 관례: 컬렉션 `/doctors`, 항목 `/doctors/[id]`).

## 1. 공개 화면 (`src/app/(frontend)`)

| # | 경로(제안) | 화면 | PRD | 기능 ID | 메뉴 위치 | 상태 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `/` | 홈 | 11-1 홈 | F003, F004, F009(카드), F016 | 로고·기관명 | 승인 |
| 1-1 | `/doctors` | 의료진 목록(3명) | 11-1 의료진 상세(PRD는 "별도 목록 페이지 없음"이라 했으나 사용자 지시로 추가) | F005 | 메뉴 밖(머리말 "의료진"은 `/doctors/1`로 연결) | 사용자 지시 |
| 2 | `/doctors/1` | 의료진 상세 — 1진료실 임미정 | 11-1 의료진 상세 | F005, F006 | 머리말 "의료진"(첫 화면) | 승인 |
| 3 | `/doctors/2` | 의료진 상세 — 2진료실 박미희 | 11-1 의료진 상세 | F005, F006 | 의료진 탭, 홈 카드 | 승인 |
| 4 | `/doctors/3` | 의료진 상세 — 3진료실 윤예인 | 11-1 의료진 상세 | F005, F006 | 의료진 탭, 홈 카드 | 승인 |
| 5 | `/counselors` | 상담진 — 첫 선생님(장수진) 화면. canonical은 `/counselors/4` | 11-1 상담진 | F007 | 머리말 "상담진", 의료진 상세 탭 | 승인 |
| 5-1 | `/counselors/[id]` | 상담진 상세 — 선생님 한 분(`[id]` = 상담진 id 4·5·6) | 11-1 상담진(와이어프레임 상담진 2안 `CounselorE2*`) | F007 | 상담진 선생님 탭, 다른 상담 선생님 카드 | 사용자 결정(2026-10-29, 경로 방식) |
| 6 | `/guide` | 진료 안내 | 11-1 진료 안내 | F008 | 머리말 "진료 안내" | 승인 |
| 7 | `/programs` | 치료 프로그램 | 11-1 치료 프로그램 | F009 | 머리말 "치료 프로그램" | 승인 |
| 8 | `/facilities` | 내부시설 | 11-1 내부시설 | F010 | 머리말 "내부시설" | 승인 |
| 9 | `/location` | 오시는 길 | 11-1 오시는 길 | F011 | 머리말, 오른쪽 고정 바, 모바일 하단 바 | 승인 |
| 10 | `/notices` | 공지사항 목록 | 11-1 공지사항 | F012 | 머리말 "공지사항" | 승인 |
| 11 | `/notices/[id]` | 공지 상세 | 11-1 공지 상세 | F012 | 메뉴 밖 | 승인 |
| 12 | `/faq` | 자주 묻는 질문 | 11-1 자주 묻는 질문 | F017 | 메뉴 밖(홈 카드에서만) | 승인 |
| 13 | `/intake` | 초진 접수 목록 | 11-1 초진 접수 | F013 | 머리말 주 버튼, 모바일 하단 바 | 승인 |
| 14 | `/intake/new` | 초진 접수 글쓰기(새 글) | 11-1 초진 접수 글쓰기 | F013 | 메뉴 밖(목록의 글쓰기) | 승인 |
| 15 | ~~`/intake/[id]`~~ | 없앴다(사용자 결정 2026-11-14). 글 비밀번호 확인·내 글 수정은 `/intake` 안에서 한다(아래). 형식이 맞는 예전 주소는 Proxy가 `/intake`로 보낸다 | 11-1 초진 접수 글 보기 · 글쓰기(수정 모드) | F013 | — | 폐지 |
| 15-1 | ~~`/intake/[id]/edit`~~ | 없앴다(사용자 결정 2026-11-14). Proxy가 `/intake`로 보낸다 | — | F013 | — | 폐지 |
| 16 | 위에 없는 모든 주소 | 404 | 11-1 404 | F015 | 없음 | 승인 |

- 11행 `/notices/[id]`의 `id`가 무엇인지(순번·slug·DB id)는 PRD에 없다 → **미정**. Task 004에서 정한다.
- 초진 접수 글 보기(`/intake/[id]`)·수정 화면(`/intake/[id]/edit`, 사용자 결정 2026-11-03)은 2026-11-14에 없앴다. 글마다의 주소가 없다.
- **글 비밀번호 팝업 → 목록 자리 수정 화면**(사용자 결정 2026-11-14: 글은 캐시 없이 열 때마다 비밀번호, 게시판 목록만 예외).
  - `/intake` 목록에서 글(내 글·남의 글 구분 없음)을 누르면 페이지를 옮기지 않고 목록 위에 비밀번호 팝업이 뜬다(`site/dialog`, 배경 어둡게 하지 않음). 팝업에는 제목·처리 상태, 비밀글이 아니면 기타 특이사항, 글 비밀번호 칸·확인·닫기가 있다.
  - 비밀번호가 맞으면 팝업이 닫히고 목록 자리에 "내 글 수정" 화면이 펼쳐진다(제목·처리 상태·병원 답변 + 수정 폼). '내 글 보기' 단계는 없다. 저장·취소하면 목록으로 돌아온다(저장했으면 목록 내용을 새로 받고 "고친 내용을 저장했습니다"를 알린다).
  - 본문과 수정 저장 권한값(그 글 하나, `VIEW_TOKEN_MINUTES` 30분, HMAC)은 비밀번호 확인 Server Action 결과에만 담는다. 쿠키·주소·브라우저 저장소에 두지 않고 화면 상태로만 들고 있다가 저장할 때 폼 값으로 보낸다. 서버가 다시 확인한다. 권한값이 끝나면 목록으로 돌아가 다시 비밀번호를 받는다.
  - 새로 고침·뒤로/앞으로 가기·다른 탭은 목록이다. 화면을 떠나면(Activity 숨김·bfcache) 팝업·수정 화면 상태를 버린다.
  - 잠긴 동안(비밀번호 5번 실패 등)은 팝업의 비밀번호 칸·확인 버튼을 막고 남은 분을 보인다. 서버는 그동안의 시도를 계속 막는다.
  - 예전 주소 `/intake/{publicId}`(`?view=…`, `/edit` 포함)는 Proxy가 `/intake`로 보낸다(GET·HEAD). 형식이 틀린 `publicId`는 그대로 첫 요청부터 404다.
- 마감 안내창은 화면이 아니라 목록 위 모달이므로 경로가 없다(PRD 11-1 초진 접수).

## 2. 어드민 화면 (1차)

PRD 11-2. 관리자 주소는 **확인 필요 3번**이라 미정이다. Payload 관리자 안의 커스텀 뷰 자리로만 두며, `src/app/(payload)` 폴더는 수정하지 않는다.

| # | 화면 | PRD | 기능 ID | 주소 | 상태 |
| --- | --- | --- | --- | --- | --- |
| A1 | 관리자 로그인 | 11-2 | F020(부분) | Payload 기본 로그인 화면(주소 미정, 확인 필요 3번) | 미정 |
| A2 | 초진접수 조회(목록 + 마감 스위치) | 11-2 | F030(부분), F027(부분) | 커스텀 뷰 자리, 주소 미정 | 미정 |
| A3 | 초진접수 상세 | 11-2 | F030(부분), F032(한 줄 기록) | 커스텀 뷰 자리, 주소 미정 | 미정 |

공개 화면에는 어드민으로 가는 링크를 두지 않는다(PRD 4장).

## 3. 현재 저장소에 이미 있는 경로

| 경로 | 위치 | 비고 |
| --- | --- | --- |
| `/` | `src/app/(frontend)/page.tsx` | Next.js 시작 템플릿. Task 002-2에서 빈 홈 골격으로 교체 |
| `/intake/preview/{publicId}` | `src/app/(frontend)/intake/preview/[publicId]/route.ts` | 공개글을 목록에서 펼칠 때 읽는 GET Route Handler(2026-11-16). 제목·상태·희망 의사·기타 특이 사항·병원 답변만 JSON 으로 돌려주고 이름·생년월일·전화번호는 없다. 비밀글·없는 글·형식이 틀린 id 는 404, `Cache-Control: no-store`. 읽기만 하므로 Server Action 대신 GET 이다(액션은 하나씩 순서대로 보내 비밀번호 확인과 줄을 선다). Proxy 의 `/intake/:id` 와 겹치지 않는다 |
| `/dev/screen-states` | `src/app/(frontend)/dev/screen-states/page.tsx` | Task 005 상태 검토 페이지(목록·상세·작성·마감 안내·빈 상태·오류 상태, 가짜 데이터). **개발 서버에서만 열린다.** production 빌드에서는 `notFound()`로 404이고 메타데이터도 비운다(`pnpm start`에서 404, 본문·제목 미노출 확인). 1차 어드민 화면은 넣지 않는다(screen-flow 7-2 B안) |
| `/dev/side-bar-compare` | `src/app/(frontend)/dev/side-bar-compare/page.tsx` | 오른쪽 고정 바 모양 비교(짧은 라벨 한 줄 선택안, 이전 안, 아이콘만, 참고 사이트 단색). **개발 서버에서만 열린다.** production 빌드에서는 `notFound()`로 404이고 메타데이터도 비운다. 배포 전 처리 항목이 늘지 않는다. |
| `/dev/intake-access-check` | `src/app/(frontend)/dev/intake-access-check/route.ts` | 글 비밀번호 확인·시도 제한을 로컬 DB로 점검하는 Route Handler(Task 012-3). 열람 토큰 쿠키 단계는 쿠키를 없애며 지웠다(2026-11-14). 부를 때마다 `[테스트]` 가짜 글 1건을 만든다(지우지 않음). **개발 서버에서만 열린다.** production 빌드에서는 404 |
| `/dev/staff-check` | `src/app/(frontend)/dev/staff-check/route.ts` | 로컬 DB에 가짜 직원 테스트 계정 2개(활성·비활성)를 만드는 Route Handler(Task 015). 같은 이메일이면 건너뛴다. **개발 서버에서만 열린다.** production 빌드에서는 404 |
| `/admin/*` | `src/app/(payload)/admin/[[...segments]]` | Payload 관리자 |
| `/admin` (첫 화면) | `payload.config.ts` `admin.components.views.dashboard` → `src/components/admin/views/intake-list-view.tsx` | 1차 어드민 초진접수 조회(마스킹 목록 + 접수 마감 스위치, `?page=`). 활성 직원만(Task 016) |
| `/admin/intake/{publicId}` | `admin.components.views.intakeDetail` → `src/components/admin/views/intake-detail-view.tsx` | 초진접수 상세(마스킹, `?view=raw`일 때만 원문). 열 때마다 `audit-logs` 한 행. 잘못된 id는 Payload Not Found. 주소는 잠정(확인 필요 3번) |
| `/admin/staff` | `admin.components.views.staffAccounts` → `src/components/admin/views/staff-accounts-view.tsx` | 원장 전용 관리자 계정(목록·관리자/원장 추가·삭제). 관리자가 어드민을 운영하고 그만두면 원장이 계정을 지운다. 열람 기록에는 이름·이메일이 남는다. 원장이 아니면 `/admin`으로. 메뉴 링크는 `afterNavLinks`(`staff-nav-link.tsx`)로 원장에게만 [사용자 결정 2026-11-07] |
| `/api/*`, `/api/graphql`, `/api/graphql-playground` | `src/app/(payload)/api/...` | Payload REST·GraphQL |

## 4. 경로 점검

- **중복 없음**: 위 공개 경로는 서로 다르다(15 `/intake/[id]`·15-1 `/intake/[id]/edit`는 2026-11-14에 없앴다). Proxy는 `/intake/new`를 그대로 두고, 22자 `publicId` 형식의 `/intake/{id}`만 `/intake`로 보낸다. `publicId`는 `new`가 될 수 없다(Task 004에서 `publicId` 형식으로 보장).
- **예약 경로**: `/admin`, `/api`는 `(payload)`가 쓰므로 공개 화면에서 쓰지 않는다. 이전의 `(frontend)` catch-all은 삭제했고 미일치 주소는 `global-not-found`가 처리한다(9장).
- **`/doctors` 목록**: PRD는 "별도 목록 페이지 없음"이고 머리말 "의료진"은 1진료실 첫 화면으로 간다. 사용자가 REST 관례에 따라 `/doctors`는 전체 목록이 맞다고 지시해 목록 페이지를 만들었다. 머리말 메뉴 링크는 PRD대로 `/doctors/1`이다. PRD 문구와 달라진 점이므로 PRD 갱신은 사용자 결정에 맡긴다.
- **의료진 탭의 상담진**: 탭 "상담진"은 `/counselors`로 간다(PRD 11-1). 즉 의료진 상세 탭 4개 중 3개만 `/doctors/[id]`이다.
- **상담진 선생님별 주소**: 상담진 2안은 선생님마다 탭으로 나눈다. 탭과 "다른 상담 선생님" 카드는 `/counselors/[id]`로 가고(사용자 결정 2026-10-29, 쿼리 `?counselor=` 대신 경로 방식), `/counselors`는 첫 선생님 화면을 같은 컴포넌트로 보여 준다. 내용이 같은 두 주소라 `/counselors`의 canonical은 `/counselors/4`다. `[id]`는 상담진의 직원 id(4~6)다. 의료진 `[id]`도 같은 직원 id(1~3)를 쓴다(사용자 결정 2026-11-06, 이전에는 진료실 번호였다). 의료진·상담진이 직원 명단 하나를 같이 써서 상담진은 4부터다. 목록에 없는 id는 `notFound()`로 404다.

## 5. Next.js 16.4.2 문서 확인 결과

설치된 `node_modules/next/dist/docs/01-app`과 `docs/guides/nextjs-16.4.2.md`를 읽고 확인했다. 이 프로젝트는 `cacheComponents: true`, `partialPrefetching: true`다(`next.config.ts`).

| 항목 | 확인한 내용 | 적용 |
| --- | --- | --- |
| `not-found` | `notFound()` 호출 시 가장 가까운 `not-found`가 렌더링된다. 스트리밍 시작 전이면 404, 시작 후면 200이며 둘 다 `noindex` meta가 들어간다. props를 받지 않는다. | `(frontend)/not-found.tsx`(notFound() 호출 경로). 실제 HTTP 상태는 production에서 확인(Task 002-7, 확인 필요 32번) |
| `global-not-found` | 실험적(`experimental.globalNotFound`). 루트 레이아웃이 여러 개일 때 쓰는 용도이며 레이아웃을 거치지 않아 CSS·폰트·테마를 직접 넣어야 한다. | **쓴다**(사용자 승인 2026-10-29). `src/app/global-not-found.tsx`가 `<html>`·폰트(`src/lib/fonts.ts`)·`globals.css`를 직접 넣고 공통 틀 `SiteShell`과 404 본문 `NotFoundContent`를 `(frontend)` 레이아웃·`not-found.tsx`와 같이 쓴다. 이전 catch-all(`[...slug]`)은 삭제했다 |
| `loading` | 같은 세그먼트의 `page`를 자동으로 `<Suspense>`로 감싼다. 렌더링 계층은 layout → template → error → loading → not-found → page. | 위치 방침은 Task 002-8에서 정한다 |
| `error` | 반드시 Client Component(`'use client'`). 같은 세그먼트의 `layout`·`template`은 잡지 못하고 하위 `loading`·`not-found`·`page`를 감싼다. 루트 레이아웃 오류는 `global-error`가 필요하다. 이벤트 핸들러·비동기 코드의 오류는 잡지 못한다. | `(frontend)/error.tsx`는 Task 002-8. `global-error`는 이 Task 범위 밖(필요 여부 미정) |
| 동적 세그먼트 | `[slug]`는 동적, `[...slug]`는 catch-all. `page`나 `route`가 있어야 경로가 공개된다. `_folder`는 라우팅에서 빠진다. | 경로 전용 코드는 `_components/`에 둔다(Task 002-3) |
| `generateStaticParams` + Cache Components | **최소 1개 이상의 params를 반환해야 한다. 빈 배열은 빌드 오류.** 값을 모르면 자리 표시 값을 반환하고 페이지에서 `notFound()`로 처리하는 방법이 있으나 빌드 시점 검증이 약해진다. | `/doctors/[id]`은 의료진 직원 id `[{id:'1'},{id:'2'},{id:'3'}]`(Task 002-4). `/counselors/[id]`는 상담진 id `[{id:'4'},{id:'5'},{id:'6'}]`. `/notices/[id]`·`/intake/[id]`는 반환할 값이 아직 없다 |
| 라우트 세그먼트 설정 | `dynamic`, `revalidate`, `fetchCache`, `dynamicParams`는 Cache Components에서 제거되어 쓸 수 없다. | 목록에 없는 `id`는 `dynamicParams` 대신 페이지에서 `notFound()` |
| 동적 `params` | `params`는 Promise다. 요청 시점 값에 접근하는 컴포넌트는 `<Suspense>` 밖에서 쓰면 blocking-route로 빌드가 막힌다. | `[id]` 두 곳은 `params.then(...)`을 `<Suspense>`로 감싼다(Task 002-5) |

### 아직 모르는 것 (임의로 정하지 않음)

- `/notices/[id]`·`/intake/[id]`처럼 `generateStaticParams`에 줄 값이 없는 동적 경로가 Cache Components 빌드에서 어떻게 동작하는지는 문서만으로 단정하지 않는다. Task 002-5 구현 후 `pnpm build`로 확인하고, 실패하면 동적 세그먼트 문서의 "With Cache Components" 절을 따라 방식을 다시 정한다.
- 미일치 주소의 production HTTP 상태(404 여부)는 production 서버로 확인한다(9장). dev 결과로 판단하지 않는다.

## 6. 사용자 확인 결과

1. 공개 경로명: Task 002 실행 지시로 승인.
2. `/doctors`: 사용자 지시로 목록 페이지를 만든다(위 4장 참고).

## 7. 로딩·오류 화면 위치 방침

- `src/app/(frontend)/error.tsx`: 공개 화면 전체의 예상하지 못한 오류 경계(Client Component, `retry` 버튼). `(frontend)/layout.tsx`의 오류는 잡지 못한다. 모양은 404 화면과 같은 제목 크기에 공통 버튼이다(Task 017).
- `global-error.tsx`: 만들지 않는다. 루트 레이아웃 오류를 따로 처리할 필요가 있는지는 미정이다. (frontend)·(payload) 두 루트 레이아웃이 각자 `<html>`을 가져 둘 다 덮으려면 구조 검토가 필요하다.
- `loading.tsx`: 지금은 만들지 않는다. 모든 골격 페이지가 동기 정적이며, 데이터 조회가 생기는 화면(공지·초진 접수)에서 해당 세그먼트에 둔다. 전역 `(frontend)/loading.tsx`는 정적 셸 위에 깜빡임을 만들 수 있어 데이터 Task에서 판단한다.
- 동적 `[id]`는 `<Suspense fallback>`으로 감싸 로딩 자리를 이미 확보했다.

## 8. 어드민 커스텀 뷰 자리

관리자 주소는 확인 필요 3번이라 미정이다. `src/app/(payload)`는 Payload가 생성·관리하므로 수정하지 않는다(`custom.scss` 제외).

| 화면 | 자리 | 구현 시점 |
| --- | --- | --- |
| 관리자 로그인 | Payload 기본 로그인 화면을 그대로 사용 | Task 003(진입 확인) |
| 초진접수 조회(목록 + 마감 스위치) | `payload.config.ts`의 `admin.components.views` 커스텀 뷰 | Task 016 |
| 초진접수 상세 | 같은 방식의 커스텀 뷰 | Task 016 |

공개 `(frontend)` 라우트 아래에는 어드민 경로를 만들지 않는다.

## 9. production 검증 (pnpm build → pnpm start -p 3111, 2026-10-29)

현재 설정(`partialPrefetching: false`)에서 측정했다. 서버를 새로 띄운 뒤 처음 받은 응답과 다시 요청한 응답이 같다.

| 주소 | HTTP 상태 | 비고 |
| --- | --- | --- |
| `/no-such-page` | 404 | `noindex` meta 있음 |
| `/doctors` | 200 | 목록 |
| `/doctors/1`, `/2`, `/3` | 200 | 빌드 때 프리렌더 |
| `/doctors/9`, `/doctors/abc` | **404** | 첫 요청부터 404 |
| `/notices/1`, `/intake/abc` | 200 | id 검증은 후속 Task |
| `/intake/new` | 200 | |
| `/admin` | 200 | Payload |
| `/api/users` | 403 | Payload. 비로그인 접근 거부 |

**설정 변경 기록 (확인 필요 32번 관련)**

- `partialPrefetching: true`에서는 `/doctors/[id]`의 `generateStaticParams`에 없는 id(`/doctors/9`)가 서버 재시작 뒤 첫 요청에서 200이고 재요청부터 404였다. 본문은 404 화면이고 `noindex`가 들어 있었다.
- **원인**: `true`에서는 목록에 없는 주소의 첫 방문에 App Shell을 즉시 보낸다(`02-guides/incremental-static-regeneration-cache-components.md`). 응답 상태가 200으로 나간 뒤 `notFound()`가 실행된다. 페이지에서 `params`를 Suspense 밖에서 await하거나 `layout.tsx`에서 먼저 검사해도 같았다.
- **조치**: 사용자 결정으로 `next.config.ts`의 `partialPrefetching`을 `false`로 바꿨다. 이후 `/doctors/9`는 첫 요청부터 404다. 가이드·ROADMAP·component-patterns의 해당 문구도 함께 고쳤다.
- 정적 폴더 `doctors/1`, `2`, `3`로 나누는 방법은 REST 규격(`/doctors/[id]`)에 맞지 않아 쓰지 않았다.
- `/intake/[id]`는 id 검증이 없어 어떤 값이든 200이다(Task 014).
- `/notices/[id]`(Task 011): 게시일은 요청 시점에 비교해야 해서 페이지 안의 `notFound()`로는 상태가 200으로 나간다(정적 셸이 먼저 흐름). 그래서 `src/proxy.ts`(matcher `/notices/:id`)가 렌더 전에 id 형식(`isValidNoticeId`)·게시 상태·게시일(KST)을 검사하고, 아니면 맞는 경로가 없는 주소로 rewrite 해 `global-not-found`(404)를 보인다. 운영 빌드에서 없는 id·`abc`·`01`·`0`·범위 초과·초안·미래 게시일 공지가 첫 요청부터 404, 게시된 공지는 200이다. 1차 공지는 코드 데이터라 Proxy가 직접 읽는다. 2차 DB로 옮길 때 이 조회를 바꾼다.
  - (2026-11-17 Netlify 대응) Proxy는 Payload·DB를 직접 부르지 않는다. Netlify는 Node.js Proxy를 엣지 함수로 묶고 C++ 애드온(sharp)이 있으면 빌드를 멈추기 때문이다. 게시 상태·게시일 판단은 같은 사이트의 `GET /notices/{id}/visibility`(`{ "visible": true|false }`, 페이지와 같은 `findVisibleNotice`)에 묻는다. 형식이 틀린 id는 묻지 않고 바로 404다. 확인 주소가 답하지 못하면(시간 초과·5xx) 막지 않고 페이지로 넘기고, 그때만 페이지의 not-found 화면(200 + `noindex`)이 된다.

**확인 필요 32번의 답 (Task 017, 2026-11-13 운영 빌드)**

- 없는 주소는 HTTP 404다: 미일치 주소, `/doctors/9`·`/counselors/9`, `/notices/99`·게시 전 공지, 형식이 틀린 `/intake/bad`.
- 예외는 형식이 맞는 없는 초진 접수 글 주소(`/intake/{22자}`와 그 `/edit`)로, 200 + 404 화면 + `noindex`다. 글이 있는지는 화면을 그리는 중에 알게 된다. (2026-11-14부터 형식이 맞는 `/intake/{22자}`·그 `/edit`는 Proxy가 `/intake`로 보낸다.)
- 측정 표는 [`screen-flow.md`](./screen-flow.md) 16-2다.

**404 화면 개선 (Task 006, 사용자 승인 2026-10-29)**

- **이전 상태**: `(frontend)/[...slug]` catch-all이 `notFound()`를 불렀다. production 응답은 상태 404 + `noindex`였지만 HTML 본문이 비어(`<body>`에 스크립트뿐) JS 없이는 빈 화면이었다. 프리렌더 산출물(`.next/server/app/[...slug].html`)도 1.2KB 빈 쉘이었다.
- **조치**: `experimental.globalNotFound`를 켜고 `src/app/global-not-found.tsx`를 만들었다. catch-all은 삭제했다. 폰트는 `src/lib/fonts.ts`, 공통 틀은 `site/site-shell.tsx`, 404 본문은 `site/not-found-content.tsx`로 빼서 `(frontend)` 레이아웃·`not-found.tsx`와 같이 쓴다. `"use client"`는 없다(전부 서버 컴포넌트).
- **측정(`pnpm build` → `pnpm start`)**:

| 주소 | 상태 | 본문 404 문구 | 머리말·꼬리말 | 비고 |
| --- | --- | --- | --- | --- |
| `/no-such-page`, `/a/b/c` | 404 | **있음** | **있음** | `lang="ko"`, `noindex`. JS를 끈 브라우저에서도 보임(360px 라이트, 1280px 다크, 가로 스크롤 0) |
| `/admin/nope` | 200 | — | — | Payload가 처리(이전과 같음) |
| `/api/nope` | 404 | — | — | Payload REST(이전과 같음) |
| `/dev/screen-states` | 404 | 없음 | 없음 | 아래 남은 제한 |
| `/dev/side-bar-compare` | 404 | 없음 | 없음 | 아래 남은 제한 |

**남은 제한**

- `notFound()`를 부르는 **등록된 경로**(`/doctors/9`, `/doctors/abc`, production의 `/dev/screen-states`·`/dev/side-bar-compare`)는 응답이 Next의 오류 쉘(`<html id="__next_error__">`)이라 HTML 본문이 비어 있고 클라이언트가 RSC로 그린다. 상태 404, `noindex`는 있다. 원인은 Next 내부의 오류 렌더 경로(`app-render.js` `getErrorRSCPayload`)로 확인했고, 이번 변경 전에도 같았다. 우리 링크는 1~3뿐이라 JS를 끄고 잘못된 id를 직접 입력한 경우에만 해당한다.
- 해결 후보: Proxy에서 id 형식·범위를 검사해 404 응답을 직접 반환(경로·id 규칙 이중 관리). Task 011(공지 id 검증)·014(`publicId` 검증)에서 id 검증을 넣을 때 같이 정한다.
