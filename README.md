# 도담 (dodam)

경기 용인 도담정신건강의학과의원의 홈페이지와 직원용 관리자 화면입니다. 웹빌더로 만든 기존 홈페이지를 Next.js + Payload CMS로 새로 만들어, 직원이 개발자 없이 접수 글을 관리하고 홈페이지 내용을 고칠 수 있게 했습니다.

- **인원**: 1인 개발 (기획·디자인·개발·배포)

## 주요 기능

**공개 사이트**
- 진료 안내, 의료진·상담진, 치료 프로그램, 내부시설, 오시는 길(네이버 지도), 공지사항, 자주 묻는 질문
- 초진 접수 게시판: 글 비밀번호로 수정·삭제, 접수 열림·마감 안내
- 360px 모바일 ~ 데스크톱 반응형, 라이트·다크 모드

**관리자 화면 (`/admin`)**
- 원장·관리자·직원 3단계 권한
- 초진 접수: 개인정보를 가린 목록, 원문 보기(열람 기록 남김), 접수 열기·마감, 답변, 같은 전화번호 표시
- 홈페이지 내용 수정: 저장하면 공개 사이트에 바로 반영

## 기술적으로 신경 쓴 점

- **개인정보 보호**: 접수 글의 이름·생년월일·전화번호·메모를 AES-256-GCM으로 암호화해 저장합니다. 같은 전화번호 찾기는 HMAC 해시로 하고, 글 비밀번호 시도와 글 제출은 IP 해시 기준으로 횟수를 제한합니다.
- **빠른 화면과 즉시 반영**: Next.js 16 Cache Components로 페이지를 캐시해 두고, 관리자 화면에서 저장하면 해당 캐시만 새로 고칩니다.
- **기존 주소 유지**: 기존 홈페이지의 한글 주소를 새 주소로 영구 이동시켜 검색 노출과 기존 링크를 지켰습니다. 메타데이터·JSON-LD·사이트맵도 넣었습니다.
- **품질 관리**: Vitest 테스트 파일 45개, ESLint·Prettier, 커밋 전 검사(husky). 운영 DB는 마이그레이션으로만 바꿉니다.

## 기술 스택

| 분류 | 사용 |
| --- | --- |
| 프레임워크 | Next.js 16 (App Router), React 19, TypeScript |
| CMS·관리자 | Payload CMS 3 |
| DB·저장소 | PostgreSQL, Supabase Storage |
| 스타일 | Tailwind CSS v4, shadcn/ui |
| 테스트 | Vitest |
| 배포 | Vercel |

## 시작하기

Node.js 24, pnpm, PostgreSQL이 필요합니다.

```bash
git clone https://github.com/Luceta/dodam.git
cd dodam
pnpm install
cp .env.example .env   # 값 채우기
pnpm dev               # http://localhost:3000
```

관리자 화면(`/admin`) 접속 계정은 프로젝트 관리자에게 요청해 주세요.

## 환경변수

`.env.example`을 `.env`로 복사해 채웁니다. `.env`는 커밋하지 않습니다.

```bash
# 필수: 비밀키 5개는 서로 다른 값으로 만듭니다 (openssl rand -base64 32)
PAYLOAD_SECRET=
INTAKE_ENCRYPTION_KEY=
INTAKE_PHONE_HASH_KEY=
INTAKE_VIEW_TOKEN_KEY=
INTAKE_IP_HASH_KEY=

# 필수: postgresql://<user>:<password>@<host>:<port>/<database>
DATABASE_URL=

# 사진 저장소: 모두 비우면 로컬 media/ 폴더에 저장, 배포 때는 모두 필수
# Supabase → Project Settings → Storage → S3 Connection 에서 복사
S3_ENDPOINT=            # https://<ref>.storage.supabase.co/storage/v1/s3
S3_REGION=              # ap-northeast-2
S3_BUCKET=              # media (public bucket)
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
MEDIA_PUBLIC_URL=       # https://<ref>.supabase.co/storage/v1/object/public/media

# 선택: 네이버 클라우드 플랫폼 → Maps → Application 의 Client ID (Dynamic Map)
NAVER_MAP_KEY=
# 선택: 대표 주소를 고정할 때만 (비우면 접속한 도메인을 씀)
NEXT_PUBLIC_SITE_URL=
```

- `INTAKE_ENCRYPTION_KEY`는 운영 중에 바꾸면 기존 접수 글을 읽을 수 없습니다.
- `NAVER_MAP_KEY`·`MEDIA_PUBLIC_URL`·`NEXT_PUBLIC_SITE_URL`은 빌드 때 들어가므로 바꾸면 다시 배포합니다.

## 스크립트

| 명령 | 하는 일 |
| --- | --- |
| `pnpm dev` | 개발 서버 |
| `pnpm build` | 운영 빌드 |
| `pnpm test` | 테스트 |
| `pnpm lint` | 린트 |

## 배포

`main`에 merge하면 Vercel이 운영에 배포합니다. Vercel 환경변수에는 필수 값과 사진 저장소 값을 모두 넣습니다.

## 라이선스

[MIT](./LICENSE)
