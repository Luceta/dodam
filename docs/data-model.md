# 데이터 모델과 콘텐츠 조회 규약

PRD 12장 데이터 모델의 타입 계약이다. 필드 이름은 PRD 표와 같다. 값(콘텐츠)과 Payload 컬렉션 구현은 이 문서의 범위가 아니다.

## 파일

| 파일 | 내용 |
| --- | --- |
| `src/lib/content/types.ts` | PRD 12-2 코드 데이터 11종 타입 |
| `src/lib/content/tags.ts` | 조회 함수의 `cacheTag` 이름 상수 |
| `src/lib/content/provider.ts` | 콘텐츠 조회 인터페이스(`ContentProvider`) |
| `src/lib/content/queries.ts` | `ContentProvider` 구현. 2차(Task 023-5)부터 Payload Local API 조회, 휴진·초진 접수 문구만 코드 데이터. 화면은 이 파일의 함수만 부른다 |
| `src/lib/content/payload-source.ts` | Payload 문서 → 위 타입 변환과 조회(캐시 없음). `queries.ts`와 `src/proxy.ts`가 쓴다 |
| `src/lib/content/counseling.ts` | 상담 요일(`counselingDays`·`offersTesting`) → 상담 요일 문구·요일 표 값 |
| `src/lib/content/data/` | PRD 7장 원문 코드 데이터 11종과 코드 고정 값(`programs`, `care-areas`) |
| `src/lib/content/hours.ts` | 진료시간으로 화면 문구("오전 10:00 - 오후 07:00")를 만드는 함수 |
| `src/lib/intake/types.ts` | PRD 12-1·12-3 저장 모델과 화면별 응답 타입 |
| `src/lib/ids.ts` | 주소 id 형식과 검증 함수 |
| `src/lib/kst.ts` | 날짜·시각 형식 검증 생성 함수와 KST 변환 |
| `src/lib/__type-tests__/types.check.ts` | 타입 수준 검증(`pnpm exec tsc --noEmit`으로 확인) |

## 코드 데이터 (PRD 12-2)

1차에는 Payload 콘텐츠 컬렉션을 만들지 않고 같은 필드 구조의 코드 데이터로 대체한다. 2차에 같은 이름·필드로 Payload에 옮긴다.

| 데이터 | 타입 | 2차 |
| --- | --- | --- |
| staff-members | `StaffMember` | 컬렉션 |
| books | `Book` | 컬렉션 |
| notices | `Notice` | 컬렉션 |
| banners | `Banner` | 컬렉션 |
| popups | `Popup` | 컬렉션 |
| closures | `Closure` | 컬렉션 |
| clinic-hours | `ClinicHours` | Global |
| clinic-info | `ClinicInfo` | Global |
| facility-gallery | `FacilityGallery` | Global |
| treatment-programs | `TreatmentProgram` 목록(1차 `data/programs.ts`) | Global(사용자 요청 2026-11-15, 직원이 사진·내용을 고친다) |
| intake-copy | `IntakeCopy` | `intake-settings`에 합침 |
| faqs | `Faq` | 확인 필요 50번 |

- 사진 필드는 `StaticImage { src, alt }`다. 2차에는 `media.id` 관계로 바뀐다.
- 날짜·시각 표기는 아래 "날짜와 시각"을 따른다.
- 내부 id는 코드 데이터에 숫자로 직접 둔다. 2차 DB id(Payload Postgres 기본 `serial` 정수)는 이 값을 이어받지 않고 DB가 새로 매긴다(사용자 확정 2026-11-14). 문서 사이 참조는 시드가 옛 id → 새 id로 잇는다.

### 2차 이전 시드 (Task 023-3)

`pnpm seed:content`(`scripts/seed-content.ts`)가 코드 데이터와 `public/images` 사진을 media·컬렉션·Global로 옮긴다.

- 다시 돌려도 중복이 없다. 이미 있으면 건너뛰고 덮어쓰지 않는다(관리 화면에서 고친 값을 되돌리지 않게). 같은 문서인지는 자연 키로 본다: media `filename`(`<폴더>-<파일>`, 예 `home-1.jpg`), staff-members `kind`+`name`, books `title`, notices `category`+`title`, banners `locationLabel`, popups `title`, faqs `question`. Global은 한 번이라도 저장됐으면(`updatedAt` 있음) 건너뛴다.
- users·초진 접수·열람 기록(audit_logs) 등 1차 데이터에는 쓰지 않는다. 계정·접수·열람 기록은 같은 DB에 그대로 남아 이어진다.
- 상담 요일 문구(`schedule`)는 옮기지 않고 `counselingDays`·`offersTesting`을 `data/counseling-days.ts`(1차 상담 요일 표)에서 옮긴다. 공개 화면은 이 두 값에서 문구·요일 표를 만든다(`counseling.ts`). 공지 본문은 빈 줄 단위 문단으로 나눈 Lexical 서식 텍스트가 된다.
- 운영 적용 순서: ① 운영 DB에 마이그레이션 `20261114_030418_content_collections`·`20261114_031606_media_storage` 적용 → ② 운영 `DATABASE_URL`·`PAYLOAD_SECRET`과 사진 저장소 값 여섯 개(`S3_*`·`MEDIA_PUBLIC_URL`, `docs/environment.md`. 없으면 사진이 실행한 컴퓨터의 `media/`에 저장되어 배포에서 보이지 않는다)을 넣고 저장소 루트에서 `pnpm seed:content` → ③ 출력의 옛 id → 새 id 표를 확인한다(`/doctors/[id]`·`/counselors/[id]` 주소에 쓰인다). 사진 원본은 저장소의 `public/images/{doctors,counselor,books,home,facilities,clinic program}`다. 치료 프로그램(`treatment-programs`)은 마이그레이션 `20261114_162223_treatment_programs`를 적용한 뒤 같은 시드로 들어간다(이미 시드한 DB에 다시 돌려도 다른 데이터는 건너뛴다). 공백이 든 사진 경로는 저장 이름에서 공백을 `-`로 바꾼다(`clinic-program-brain-_map.jpg`). 시드는 시작할 때 접속 DB 호스트를 출력하므로 대상이 맞는지 먼저 본다.
- 개발 모드(`NODE_ENV`가 production이 아님)로 실행하면 Payload가 시작할 때 DB 스키마를 맞추는(push) 단계가 돈다. 운영 DB에 실행할 때는 `NODE_ENV=production`을 함께 준다(로컬이 아닌 DB에 이 값 없이 실행하면 시드가 시작 전에 멈춘다).

## 날짜와 시각

**저장은 2차 Payload `date` 필드가 UTC로 저장하는 표기 그대로 하고, 표시와 비교할 때만 한국 시각(KST)으로 바꾼다**(PRD 18·19장). 1차 코드 데이터와 2차 DB의 표기가 같아 2차 이전이 그대로이고, 저장 값에 시간대 변환이 섞이지 않는다.

| 값 | 타입 | 저장 표기 | 표시·비교 |
| --- | --- | --- | --- |
| 팝업 노출 기간, 다음 접수 일시 | `IsoDateTime` | UTC ISO 8601 `2026-10-02T15:00:00.000Z` | 시점끼리 비교. 표시는 KST |
| 휴진 시작·종료, 공지 게시일 | `IsoDateTime` | 같은 UTC ISO | `toKstDate`로 한국 날짜로 바꿔 비교·표시. 하루 휴진은 시작·종료가 같은 한국 날짜 |
| 진료시간, 단축 진료 시작·종료 | `KstTime` | `HH:mm` | 하루 중 벽시계 시각이라 UTC로 쓸 수 없다. Payload에도 시각 전용 필드가 없어 문자열이다 |

- 날짜 값을 UTC 자정(`2026-10-03T00:00:00.000Z`)으로 써도 한국 시각으로는 같은 날 09:00이라 같은 날짜가 된다. UTC 00:00~14:59는 같은 한국 날짜다. 데이터를 쓰는 사람이 오프셋을 계산하지 않아도 된다.
- 세 타입은 브랜드 타입이다. 평문 `string`을 대입할 수 없고 `isoDateTime()`, `kstTime()` 생성 함수를 거쳐야 한다. 형식이 틀리거나 달력에 없는 값(`2026-02-31`)이면 데이터 모듈이 로드될 때 던진다.
- `toKstDate(instant)`는 시점을 한국 날짜(`KstDate`)로 바꾼다. 결과는 0을 채운 문자열이라 날짜끼리 `<=`로 비교해도 순서가 맞다. 한국 시각 00:30(`...T15:30:00.000Z`)도 다음 날짜로 계산된다(PRD 13-4 수락 기준).
- 화면에는 한국 시각(KST)으로 표시하고 형식은 와이어프레임을 따른다. 와이어프레임 파일은 저장소에 없고 PRD는 "절대 날짜로 표기하고 `1달 전` 같은 상대 시간은 쓰지 않는다"(PRD 7-8)까지만 정했다. 구체 형식(`2026.10.03`, `10월 3일` 등)은 미정이며 화면을 만드는 Task에서 와이어프레임을 보고 정한다. 표시용 포맷 함수는 그때 `kst.ts`에 더한다.
- `kst.ts`는 `new Date()`를 만들지 않는다. 현재 시각은 호출하는 쪽이 요청 시점에 만들어 넘긴다.

## 접수 DB 모델 (PRD 12-1·12-3)

저장 모델은 서버 전용이다. 모든 컬렉션은 `access` 전부 false, GraphQL 비활성화, 메뉴 숨김이며 서버 코드만 읽고 쓴다(PRD 13-1).

| 저장 모델 | 타입 | 비고 |
| --- | --- | --- |
| intake-requests | `IntakeRequestStored` | 원장·관리자가 관리 화면에서 글마다·골라서·마감 뒤 전체를 지우고, 작성자는 비밀번호 확인 뒤 자기 글을 지운다(사용자 요청 2026-11-16) |
| intake-request-revisions | `IntakeRequestRevisionStored` | 글을 지울 때 함께 지운다 |
| intake-rate-limits | `IntakeRateLimitStored` | IP 평문은 저장하지 않는다. 키 종류: `{publicId}.{IP HMAC}`(IP별 비밀번호 실패), `post.{publicId}`(글 전체 실패), `submit-{분}m.{IP HMAC}`(새 글 제출 창). 늘리기는 `src/lib/intake/access.ts`의 SQL 한 문장(원자적) |
| intake-settings (Global) | `IntakeSettingsStored` | 1차에는 `isOpen` 하나 |
| users 추가 필드 | `StaffUserExtraFields` | `name`, `role`, `isActive` |
| audit-logs | `AuditLogStored` | 글 내용과 전화번호 해시는 넣지 않는다. 볼 때의 계정 이름·이메일(`actorName`·`actorEmail`)을 함께 남겨 계정을 지워도 기록이 남는다(사용자 결정 2026-11-07). 글을 지우면 `request` 연결만 비고 기록은 남는다. 글 삭제·전체 삭제·작성자 삭제 기록은 지운 글 수(`itemCount`)만 남긴다. 작성자 삭제는 계정이 없어 `actor`가 비어 있다(마이그레이션 `20261116_083136_intake_delete`) |

- 암호화 대상(`name`, `residentIdFront7`, `phone`, `memo`, `previousContent`)은 `EncryptedText` 브랜드 타입이다. 평문 `string`을 그대로 대입하면 타입 오류가 난다.
- `residentIdFront7`은 칸 이름만 그대로이고 2026-11-16부터 생년월일 6자리(YYMMDD)를 담는다(사용자 결정). 예전 글에는 앞 7자리가 남아 있어 읽는 쪽은 둘 다 받는다.
- 관리자 찾기용 HMAC은 `phoneHash`(전체 번호), `phoneLast4Hash`(뒷자리 4자리), `birthDateHash`(주민등록번호 앞 6자리)다(사용자 요청 2026-11-16). 뒤의 두 칸은 마이그레이션 `20261116_071035_intake_search_hashes`로 생기고, 새 글·작성자 수정 때 `requests.ts` 가 채운다. 칸이 생기기 전 글을 채우는 코드는 두지 않는다(2026-11-16 리뷰: 찾을 때마다 채우면 저장된 찾기 주소로 바로 들어올 때 빠지고, 수정과 겹치면 덮어쓴다). 운영 DB 는 글이 0건인 상태에서 이 마이그레이션을 적용하고, 적용 뒤 `select count(*) from intake_requests where phone_last4_hash is null or birth_date_hash is null` 가 0 인지 확인한다(로컬도 0건, 2026-11-17 확인).
- `PublicId`도 브랜드 타입이다. `isValidPublicId`를 거친 값만 `PublicId`가 된다.

## 응답 타입

화면마다 필요한 필드만 담은 별도 타입이다. 어느 응답에도 `passwordHash`, `submissionKey`, `phoneHash`, 내부 숫자 `id`가 없다. 어드민도 글을 `publicId`로 가리키고, 서버가 내부 id로 바꿔 `audit-logs`에 기록한다.

| 응답 | 타입 | 담는 것 |
| --- | --- | --- |
| 공개 접수 목록 한 줄 | `PublicIntakeListItem` | `publicId`, 제목, 가린 작성자, 작성일, 상태, 비밀글 여부 |
| 글 보기 1단계(비밀번호 확인 전) | `AuthorIntakeLockedView` | `publicId`, 제목, 상태. 공개글이면 펼친 칸에 보일 희망 의사·기타 특이 사항·병원 답변도 담는다(비밀글은 담지 않음, 사용자 결정 2026-11-16) |
| 글 보기 2단계(확인 후) | `AuthorIntakeView` | 본인 글의 복호화한 내용. 캐시 금지 |
| 어드민 목록 한 줄 | `AdminIntakeListItem` | 마스킹한 이름·전화번호 |
| 어드민 상세(기본) | `AdminIntakeDetail` | 마스킹한 값, 동의 정보, 공개 여부(`isSecret`, 공개글이면 답변도 누구나 본다는 안내에 쓴다) |
| 어드민 원문 보기 | `AdminIntakeRawContent` | "원문 보기"를 누른 응답에만 담는다. 캐시 금지 |

PRD 11-1은 공개 목록에 비밀글 잠금 표시를 요구하므로 `PublicIntakeListItem`에 `isSecret`을 둔다.

## 주소 id (REST 규격)

주소는 리소스의 안정적인 식별자를 쓴다. 없는 id와 형식이 잘못된 id는 모두 404로 같게 처리한다.

| 주소 | 형식 | 검증 |
| --- | --- | --- |
| `/notices/[id]` | DB id와 같은 양의 정수. 앞자리 0·부호 없음, `serial` 상한(2147483647) 이하 | `isValidNoticeId` |
| `/intake/[id]` | 128비트 무작위 값의 base64url 22자 | `isValidPublicId` |
| `/doctors/[id]`, `/counselors/[id]` | 직원 DB id. 진료실 번호가 아니다(사용자 결정 2026-11-06). 코드에 숫자로 두지 않고 데이터의 id로 링크를 만든다(머리말 "의료진"은 1진료실 원장의 id, `nav-items.ts`) | 목록에 없으면 `notFound()` |

- 접수 글은 순번을 쓰지 않는다(PRD 13-1 추측 불가). 없는 `publicId`와 틀린 비밀번호의 응답은 같게 한다.
- `/intake/new`는 화면 주소다. `publicId`가 22자라 `new`와 겹치지 않는다.

## 콘텐츠 조회 규약 (`ContentProvider`)

화면 컴포넌트는 Payload나 데이터 모듈을 직접 import하지 않고 `ContentProvider`의 함수만 부른다. 1차에는 코드 데이터를 읽고 2차에는 같은 함수가 Payload 조회로 바뀐다. 화면 코드는 바뀌지 않는다(PRD 13-5).

구현체는 `src/lib/content/queries.ts`다(Task 009, 2차 Payload 전환 Task 023-5). 그 규약은 다음과 같다.

- 모든 함수는 `async`이고 `"use cache"`를 둔다. `cacheLife("max")`와 `contentTags`의 `cacheTag`를 함께 쓴다.
- 인자와 반환값은 직렬화 가능해야 한다.
- 함수 안에서 `new Date()`, `cookies()`, `headers()`를 쓰지 않는다. 공지 게시일, 팝업 노출 기간처럼 현재 시각이 필요한 비교는 호출하는 쪽이 요청 시점에 `<Suspense>` 안에서 한다.
- 데이터를 못 읽었을 때 조용히 빈 배열이나 빈 객체를 돌려주지 않는다.
- `getNotices`와 `getNoticeById`는 게시 상태 공지(`PublishedNotice`)만 돌려준다. 게시일이 미래인지는 호출하는 쪽이 요청 시점에 `toKstDate`로 비교한다.
- 2차에 저장 훅이 같은 태그를 만료시켜 갱신한다(F028).
- 2차 사진은 media 를 채워 읽어 `{ src: media.url, alt: media.alt }`로 바꾼다. 다른 문서 참조(번역자, 팝업 연결 공지)는 1차처럼 id만 담아 상대 문서를 고쳐도 이쪽 캐시를 만료할 필요가 없다. 서식 텍스트 본문(공지·팝업)은 평문으로 바꾼다(문단은 빈 줄).
- 빌드 때 `generateStaticParams`와 정적 셸이 DB를 읽는다(사용자 확정 2026-11-14). 공지 상세의 404 검사는 `src/proxy.ts`가 Payload Local API로 공지 한 줄을 읽는다.
- 원문이 없는 일반 공지·휴진·팝업은 빈 배열로 둔다(사용자 결정 2026-11-03). 실제 내용을 받으면 `src/lib/content/data/`에 추가한다. 여러 건·페이지 상태는 개발 전용 `/dev/screen-states`의 더미로 본다.

## 진료 상태

[사용자 결정 2026-11-05: 진료 상태 표시(F002) 삭제] 임시휴진·공휴일 데이터와 어드민 없이 시각만으로 계산하면 휴진일에도 "진료 중"이 뜰 수 있어 1차에서 뺐다. 계산 코드(`src/lib/clinic-status`)도 지웠다.

## 타입 검증

테스트 프레임워크가 없어 `src/lib/__type-tests__/types.check.ts`를 `pnpm exec tsc --noEmit`으로 확인한다. 다음을 검사한다.

- 평문 `string`을 `EncryptedText`, `PublicId`, `IsoDateTime`, `KstTime`에 대입할 수 없다.
- 초안을 허용하는 `Notice`는 `PublishedNotice`가 될 수 없고, `getNotices`의 반환 타입도 초안을 허용하지 않는다.
- 응답 타입 6종에 민감 필드가 없다. 저장 모델에는 있어서 같은 검사가 실패해야 하는 대조도 함께 둔다.
- 공개 목록 항목은 필수 필드를 빼먹거나 이름 원문을 더할 수 없다.

`@ts-expect-error`가 오류를 잡지 못하면 `tsc`가 실패한다. 이 파일은 어디에서도 import하지 않는다.

## 미정 항목

| 항목 | 상태 |
| --- | --- |
| 진료 상태 색 매핑 | 삭제로 해당 없음(2026-11-05) |
| 공휴일을 휴진일에 넣는 시점 | 확인 필요 23번 |
| 원장별 진료 요일 값 | 확인 필요 24번 |
| 의료진 인사말·대표 자격 필드 | 확인 필요 35번. 필드를 만들지 않았다 |
| 코드 데이터를 TS 모듈로 둘지 DB 시드로 둘지 | 확인 필요 40번. TS 데이터 모듈로 잠정 |
| 날짜·시각의 화면 표시 형식 | 와이어프레임 기준. 와이어프레임이 저장소에 없어 미정 |
| 이름·주민등록번호·전화번호 마스킹 규칙 | 확인 필요 10번. 응답 타입은 `string`으로 둔다 |
| 비밀글 해제 가능 여부, 답변 내용 표시 | 확인 필요 19번 |
