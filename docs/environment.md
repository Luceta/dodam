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

- 비밀키 4종은 접수 기능(Task 012·014)에서 처음 쓰이므로 지금은 `payload.config.ts`가 검사하지 않는다.
- 키의 길이·형식 규칙, 보관 위치, 교체 절차는 정해지지 않았다(확인 필요 10번).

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

- `pnpm payload generate:types`와 `generate:importmap`은 `TypeError: Illegal constructor`(`undici`)로 실패한다. 이 저장소의 원래 설정에서도 같고(환경변수 변경과 무관), Node 24.22.1 환경에서의 Payload CLI 문제로 보인다. 원인은 확인하지 못했다.
- 개발 모드 `/admin`에서 Next 오류 배지가 뜬다(`Next.js encountered runtime data in generateMetadata()`). Payload 관리자의 `generateMetadata`가 요청 시점 값을 읽는 것을 Cache Components의 instant 검증(경고 수준, 개발 모드 전용)이 잡는 것이다. production 빌드와 서버에는 나오지 않는다. `(payload)`는 Payload가 관리해 페이지에 `instant = false`를 둘 수 없어서, `next.config.ts`의 `experimental.instantInsights.validationLevel`을 `'manual-warning'`으로 두었다. 이 설정은 `instant`를 명시한 세그먼트만 개발 모드에서 검증한다. 공개 화면도 명시하지 않으면 개발 모드의 instant 검증을 받지 않으므로, 필요한 화면에는 `export const instant = true`를 둔다.
- **Vercel 배포 CSS가 이전 `globals.css`로 만들어질 수 있다.** 배포(main 1a87ee7)의 CSS에 커밋 6171739에서 바꾼 `globals.css` 값이 들어가지 않았다(카카오 토큰 `--color-kakao`·`.bg-kakao` 없음, `--primary`·`--main-hover`·`--radius`가 이전 값). 같은 커밋에서 새로 쓴 유틸리티 클래스(`brightness-95`)는 생성됐다. 빌드 로그에 `Restored build cache from previous deployment`가 있고, Next 16.3부터 `next build`도 Turbopack 파일 캐시(`.next/cache/turbopack`, `experimental.turbopackFileSystemCacheForBuild` 기본 켜짐)를 쓴다. 로컬에서 운영 빌드로는 재현하지 못했다(이전 커밋으로 빌드해 캐시를 남긴 뒤 6171739로 다시 빌드, 그리고 캐시 432MB가 있는 상태에서 `globals.css` 색 토큰과 소스 클래스를 추가한 뒤 다시 빌드 모두 새 값이 CSS에 들어갔다). 반면 **개발 서버에서는 재현했다**: 서버가 뜬 뒤에 `globals.css`의 `@theme`에 색 토큰을 추가하고 그 클래스를 쓰는 소스를 고치자 CSS에 반영되지 않았고, 서버를 다시 띄워도 CSS 크기가 같은 채(276,833바이트) 예전 결과가 나왔으며, `.next/dev/cache/turbopack`을 지우고 다시 띄우자 새 클래스가 들어왔다(2026-11-02). 그래서 `@tailwindcss/turbopack` 로더 결과가 디스크 캐시에서 `@theme` 변경에 맞게 무효화되지 않을 가능성이 있지만, 배포 환경에서 같은 일이 일어났는지는 확정하지 못했다. 개발 중 새 색 토큰이 화면에 안 보이면 `.next/dev/cache/turbopack`을 지우고 다시 띄운다. 배포 뒤에는 배포 CSS에서 `--color-kakao`와 `--radius:.375rem`을 확인한다. 재발 방지 후보는 두 가지이고 둘 다 적용 여부는 미정이다.
  - Vercel 프로젝트 환경변수 `VERCEL_FORCE_NO_BUILD_CACHE=1`: 빌드 시작 때 이전 빌드 캐시를 복원하지 않는다. 설정 파일은 그대로 두고 빌드 시간만 늘어난다. 한 번만 캐시 없이 배포하려면 Redeploy 창에서 **Use existing Build Cache**를 끈다(근거: Vercel 문서 "Troubleshooting Build Errors"의 Managing Build cache).
  - `next.config.ts`에 `experimental.turbopackFileSystemCacheForBuild: false`: `next build`가 Turbopack 파일 캐시를 쓰지 않는다. 로컬 빌드도 매번 처음부터 한다(근거: `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/turbopackFileSystemCache.md`).
  - 참고: Next 문서(`turbopack.md` "Configuring webpack loaders")는 스타일시트를 변환하는 로더는 아직 지원하지 않는다고 적는데, 이 저장소는 `@tailwindcss/turbopack` 로더로 CSS를 처리한다(Tailwind 패키지 README의 사용법).
