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
