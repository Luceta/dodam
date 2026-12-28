# 환경변수

필요한 변수의 이름은 `.env.example`에 있다. 값은 `.env`에만 두고 저장소에 올리지 않는다. 읽기 코드는 `src/lib/env.ts` 하나다.

## 변수

| 이름 | 용도 | 검사 시점 | 상태 |
| --- | --- | --- | --- |
| `PAYLOAD_SECRET` | Payload 서명 비밀키 | `src/payload.config.ts` 로드 시 | 확정 |
| `DATABASE_URL` | PostgreSQL 연결 문자열 | `src/payload.config.ts` 로드 시 | 확정 |
| `INTAKE_ENCRYPTION_KEY` | 접수 필드 AES-256-GCM 암호화 키 | `getIntakeKeys()` 호출 시 | 이름 확정 전 |
| `INTAKE_PHONE_HASH_KEY` | `phoneHash` HMAC 키(암호화 키와 다른 값) | `getIntakeKeys()` 호출 시 | 이름 확정 전 |
| `INTAKE_VIEW_TOKEN_KEY` | 내 글 보기 토큰 서명 키 | `getIntakeKeys()` 호출 시 | 이름 확정 전 |
| `INTAKE_IP_HASH_KEY` | 접속 IP HMAC 키 | `getIntakeKeys()` 호출 시 | 이름 확정 전 |
| `NAVER_MAP_KEY` | 오시는 길 네이버 지도(JavaScript API v3, 좌표는 clinic-info 데이터의 mapPosition) Client ID(`ncpKeyId`). 서버 컴포넌트가 읽어 넘기므로 `NEXT_PUBLIC_` 접두사 없음, Vercel 에는 Config 로 등록(사용자 결정 2026-11-07). 지도 스크립트 주소에 실려 브라우저에 보이는 공개 값이며 네이버 클라우드 플랫폼 Maps Application 에서 Dynamic Map 사용 설정과 Web 서비스 URL 에 사이트 도메인 등록 필요 | 빌드 시 값이 들어감. 비면 지도 자리 표시 면 | 선택 |

| `S3_ENDPOINT`·`S3_REGION`·`S3_BUCKET`·`S3_ACCESS_KEY_ID`·`S3_SECRET_ACCESS_KEY`·`MEDIA_PUBLIC_URL` | 사진(media) 저장소 Supabase Storage bucket(S3 호환, `@payloadcms/storage-s3`, 사용자 결정 2026-11-17, 그 전에는 Vercel Blob). endpoint 는 `https://<ref>.storage.supabase.co/storage/v1/s3`, region 은 Supabase 프로젝트 지역, access key 는 Supabase 대시보드 Storage 설정의 S3 Connection 에서 만든다(모든 bucket 을 읽고 쓰며 RLS 를 거치지 않으므로 서버 전용). `MEDIA_PUBLIC_URL` 은 공개 bucket 주소 앞부분 `https://<ref>.supabase.co/storage/v1/object/public/<bucket>`. 브라우저는 서버가 내준 10분짜리 업로드 허가 주소로 bucket 에 바로 올린다 | `src/payload.config.ts` 로드 시(`getMediaStorage()`, 규칙은 `src/lib/media-storage.ts`). 여섯 값이 모두 비면 플러그인이 꺼지고 로컬 디스크 `media/`(git 제외)에 저장. 일부만 있으면 빠진 이름을 담아 멈춘다. `MEDIA_PUBLIC_URL` 은 `next.config.ts` 의 사진 주소 허용 목록에도 쓰여 빌드 때 값이 들어간다 | 선택(운영·미리보기 배포에는 여섯 값 모두 필요) |

- `CRON_SECRET`: Vercel Cron(`vercel.json`)이 `/api/keep-alive`를 부를 때 Authorization 헤더에 넣는 비밀값. Vercel Production 에만 넣고, 넣거나 바꾼 뒤에는 다시 배포한다. 비면 자동 조회만 401 로 거절되고 화면은 정상이다.
  - 하루 네 번(UTC 0·6·12·18시) 접수 열림·마감 값만 읽어 Supabase 무료 플랜의 정지(7일간 낮은 사용량) 가능성을 줄인다. 정지되지 않는다고 보장하지는 않는다.
  - Vercel 무료 플랜은 한 일정이 하루 한 번을 넘으면 배포가 실패한다. 그래서 `*/6` 한 줄 대신 네 줄로 적었다.
- 비밀키 4종은 접수 기능(Task 012·014)에서 처음 쓰이므로 지금은 `payload.config.ts`가 검사하지 않는다.
- `INTAKE_*` 4종은 base64 로 인코딩한 32바이트다(`openssl rand -base64 32`). 암호화 키와 `phoneHash` 키는 서로 달라야 한다. 보관 위치는 정해지지 않았다(확인 필요 10번).
- 교체: 저장 형식(`v1.<iv>.<tag>.<암호문>`)에 키 번호가 없어 옛 키와 새 키를 함께 쓰지 못한다. 키를 바꾸면 그 전에 저장한 암호문(`name`·`residentIdFront7`·`phone`·`memo`·`previousContent`)은 풀리지 않고, `phoneHash` 키를 바꾸면 그 전 글을 번호·생년월일로 찾지 못한다. 그래서 접수를 마감하고 전체 삭제(`deleteAllIntakeRequests`, 글과 수정 이력을 실제로 지움)한 직후에만 4종을 바꾼다. 코드 변경 없이 운영 절차로 한다(사용자 결정 2026-12-22). 절차는 사용자 매뉴얼 4-6.

## 비었을 때의 동작

값이 없거나 공백이면 빈 값으로 실행하지 않고 `환경변수 <이름> 이(가) 비어 있습니다.` 오류를 낸다. 오류 문구에는 변수 이름만 들어가고 값은 들어가지 않는다. 암호화 키와 `phoneHash` 키가 같은 값이면 별도 오류가 난다.

실측(2026-10-29, Node 24.22.1, 셸에서 빈 문자열 또는 가짜 값을 주입. `.env`는 열지 않음):

| 실행 | 빈 문자열 | 가짜 값(DB 계정 불일치) |
| --- | --- | --- |
| `pnpm build` | **실패**. `Failed to collect page data`와 함께 변수 이름 오류 | 성공. 빌드는 DB에 연결하지 않는다 |
| `pnpm start` | 서버는 뜬다. 정적 페이지는 200, `/api/*`는 500이며 로그에 변수 이름 오류 | 서버가 뜨고 `/api/*`는 500. 로그에 `cannot connect to Postgres` |
| `pnpm dev` | `/`는 200, `/admin`과 `/api/*`는 500이며 로그에 변수 이름 오류 | `/`와 `/admin` 200. 로그에 `cannot connect to Postgres` |

- 따라서 환경변수 없이 `pnpm build`를 돌리는 환경(예: 변수를 나중에 넣는 CI)에서는 빌드가 실패한다. 배포 환경에서는 빌드 때도 `PAYLOAD_SECRET`과 `DATABASE_URL`이 있어야 한다.
- 설정 시점 검사가 막는 것은 "빈 값으로 조용히 실행"이다. DB가 실제로 연결되는지는 요청 시점에 드러난다.

## 알려진 환경 제한

- **(해결 2026-11-06) Payload CLI `TypeError: Illegal constructor`(`undici`).** 원인은 `package.json`에 `"type": "module"`이 없던 것이다. Payload CLI 는 `tsx`의 `tsImport`로 설정을 불러오는데, 패키지가 CommonJS 로 취급되면 `undici`가 두 번 불려 `CacheStorage`의 생성 확인 심볼이 어긋났다. Payload 공식 템플릿처럼 `"type": "module"`을 두자 `pnpm payload migrate:status`·`migrate:create`가 돈다. 같은 이유로 `pnpm payload run`(직원 계정 스크립트)도 다시 확인할 대상이다.
  - **원장이 없는 기존 DB 복구**: 계정은 있는데 원장이 하나도 없으면 `/admin/staff`를 쓸 사람이 없다(첫 가입 계정만 자동으로 원장이 된다). `STAFF_EMAIL=… STAFF_NAME=… STAFF_ROLE=director STAFF_PASSWORD=… pnpm payload run scripts/create-staff-user.ts`로 원장 계정을 하나 만든다. 기존 계정을 자동으로 원장으로 올리지는 않는다.
  - `pnpm payload run`은 코드 데이터 시드(`pnpm seed:content`, 2026-11-14 로컬)에서 동작을 확인했다. 운영 적용 절차와 필요한 변수는 `docs/data-model.md` "2차 이전 시드"에 있다.
  - CLI 가 설정을 불러오면 `src/payload-types.ts`를 자동으로 만든다. 아직 생성 타입을 쓰지 않고, 이 파일이 있으면 `src/lib/intake/requests.ts` 타입 검사가 3건 깨져서 `payload.config.ts`의 `typescript.autoGenerate`를 `false`로 두었다. 생성 타입 도입은 별도 작업이다.
  - 첫 마이그레이션은 `src/migrations/20261106_095433_initial.ts`(테이블 14개 + 모든 테이블 RLS 켬)다. RLS 는 Supabase 공개 API(anon·authenticated)로 테이블을 읽지 못하게 막는 용도이고, 앱은 테이블 소유자 역할로 접속해 영향이 없다. 운영 DB(Supabase `dodam`, 서울)에는 같은 SQL 을 적용하고 `payload_migrations`에 기록했다. 로컬 DB 는 개발 모드 push 로 만든 상태라 `migrate`를 돌리지 않는다.
- 개발 모드 `/admin`에서 Next 오류 배지가 뜬다(`Next.js encountered runtime data in generateMetadata()`). Payload 관리자의 `generateMetadata`가 요청 시점 값을 읽는 것을 Cache Components의 instant 검증(경고 수준, 개발 모드 전용)이 잡는 것이다. production 빌드와 서버에는 나오지 않는다. `(payload)`는 Payload가 관리해 페이지에 `instant = false`를 둘 수 없어서, `next.config.ts`의 `experimental.instantInsights.validationLevel`을 `'manual-warning'`으로 두었다. 이 설정은 `instant`를 명시한 세그먼트만 개발 모드에서 검증한다. 공개 화면도 명시하지 않으면 개발 모드의 instant 검증을 받지 않으므로, 필요한 화면에는 `export const instant = true`를 둔다.
- **Vercel 배포 CSS가 이전 `globals.css`로 만들어질 수 있다.** 빌드 캐시를 복원한 배포에서 `globals.css` 변경(카카오 토큰 `--color-kakao`·`.bg-kakao`, `--primary`·`--main-hover`·`--radius`)이 CSS에 들어가지 않은 적이 있다. 같은 커밋의 새 유틸리티 클래스는 생성됐고, 빌드 로그에 `Restored build cache from previous deployment`가 있었다. Next 16.3부터 `next build`도 Turbopack 파일 캐시(`.next/cache/turbopack`, `experimental.turbopackFileSystemCacheForBuild` 기본 켜짐)를 쓴다. 빌드 캐시 없이 다시 배포하자 해소됐다: 배포 CSS에 `--color-kakao:#fee500`, `.bg-kakao{background-color:#fee500}`, `--primary:#5d7360`(다크 `#768d79`), `--radius:.375rem`이 있고, 홈 "카카오톡 문의"·상담진 "연구소 카카오톡 문의" 버튼 배경이 라이트·다크 모두 `rgb(254, 229, 0)`이다(2026-11-03 Playwright). 로컬 운영 빌드로는 재현하지 못했고, 개발 서버에서는 `@theme`에 색 토큰을 추가해도 `.next/dev/cache/turbopack`을 지우기 전까지 반영되지 않는 것을 재현했다. 원인이 `@tailwindcss/turbopack` 로더 결과의 디스크 캐시 무효화인지는 확정하지 못했다. 개발 중 새 색 토큰이 안 보이면 `.next/dev/cache/turbopack`을 지우고 다시 띄우고, `globals.css`를 바꾼 배포 뒤에는 배포 CSS에서 바뀐 값을 확인한다. 재발 방지 후보는 두 가지이고 적용 여부는 사용자 미결정이다.
  - A. Vercel 프로젝트 환경변수 `VERCEL_FORCE_NO_BUILD_CACHE=1`: 빌드 시작 때 이전 빌드 캐시를 복원하지 않는다. 설정 파일은 그대로 두고 빌드 시간만 늘어난다. 한 번만 캐시 없이 배포하려면 Redeploy 창에서 **Use existing Build Cache**를 끈다(근거: Vercel 문서 "Troubleshooting Build Errors"의 Managing Build cache).
  - B. `next.config.ts`에 `experimental.turbopackFileSystemCacheForBuild: false`: `next build`가 Turbopack 파일 캐시를 쓰지 않는다. 로컬 빌드도 매번 처음부터 한다(근거: `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/turbopackFileSystemCache.md`).
  - 참고: Next 문서(`turbopack.md` "Configuring webpack loaders")는 스타일시트를 변환하는 로더는 아직 지원하지 않는다고 적는데, 이 저장소는 `@tailwindcss/turbopack` 로더로 CSS를 처리한다(Tailwind 패키지 README의 사용법).

## Vercel 프로젝트 설정 (2026-11-13 CLI 조회)

- 팀 `lucetas-projects`, 프로젝트 `dodam`, Node.js 24.x. 운영 별칭 `dodam-nine.vercel.app`은 `main` 브랜치 배포다.
- Fluid compute 켜짐(`resourceConfig.fluid: true`).
- 함수 지역은 `icn1`(서울)이다. 처음에는 기본값 `iad1`(미국 워싱턴 D.C.)이었고, DB(Supabase)가 서울이라 2026-11-13 프로젝트 설정 `resourceConfig.functionDefaultRegions`를 `icn1`로 바꾸고 운영을 다시 배포했다(사용자 결정). 저장소에 `vercel.json`이 없어 프로젝트 설정이 기준이다. 지역 설정은 다시 배포해야 반영된다.
- 응답 머리글 `x-vercel-id`의 앞부분(`icn1::…`)은 요청을 받은 엣지 위치라 함수 지역을 뜻하지 않는다.
- 조회 명령(읽기 전용): `vercel project inspect dodam --scope lucetas-projects`, `vercel api /v9/projects/dodam --scope lucetas-projects`.

## 접속 IP (시도 제한·제출 제한)

- `src/lib/intake/client-ip.ts`가 읽는다. production에서는 Vercel이 넣는 `x-real-ip`·`x-vercel-forwarded-for`만 믿고, 요청자가 정할 수 있는 `x-forwarded-for`는 개발에서만 쓴다. Vercel은 요청자가 보낸 `X-Forwarded-For`를 덮어쓴다(Vercel 문서 Request headers).
- DNS는 Vercel 네임서버로 둔다(사용자 결정 2026-12-24, 매뉴얼 3-7. 그 전 결정은 Cloudflare DNS 전용). 도메인 `dodam-mind.com`은 호스팅케이알에 그대로 두고 네임서버만 바꾼다. Vercel 앞에 프록시가 없어 접속 IP는 지금 코드 그대로 읽힌다. 나중에 Cloudflare 프록시 같은 앞단을 두면 Vercel이 보는 IP가 그 앞단 것이 되어 IP별 한도가 여러 사람에게 함께 걸리므로, 그때는 IP 처리를 다시 정한다. IP를 알 수 없을 때도 글 단위 한도(`POST_MAX_FAILURES`)가 대입을 막는다.
