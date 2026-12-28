import path from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { buildConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { s3Storage } from '@payloadcms/storage-s3'

import { AuditLogs } from './collections/AuditLogs'
import { Banners } from './collections/Banners'
import { Books } from './collections/Books'
import { Faqs } from './collections/Faqs'
import { IntakeRateLimits } from './collections/IntakeRateLimits'
import { IntakeRequestRevisions } from './collections/IntakeRequestRevisions'
import { IntakeRequests } from './collections/IntakeRequests'
import { Media } from './collections/Media'
import { Notices } from './collections/Notices'
import { Popups } from './collections/Popups'
import { StaffMembers } from './collections/StaffMembers'
import { Users } from './collections/Users'
import { hasStaffRole } from './collections/staff-access'
import { ClinicHours } from './globals/ClinicHours'
import { ClinicInfo } from './globals/ClinicInfo'
import { FacilityGallery } from './globals/FacilityGallery'
import { HomeHero } from './globals/HomeHero'
import { IntakeSettings } from './globals/IntakeSettings'
import { TreatmentPrograms } from './globals/TreatmentPrograms'
import { getCoreEnv, getMediaStorage } from './lib/env'
import { mediaFileUrl } from './lib/media-storage'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const { payloadSecret, databaseUrl } = getCoreEnv()
const mediaStorage = getMediaStorage()

export default buildConfig({
  admin: {
    // /admin 로그인에 사용할 auth 컬렉션 지정
    user: Users.slug,
    // 'all' 이면 직원이 직접 고르기 전까지 기기의 화면 설정(라이트/다크)을 자동으로 따른다.
    // 계정 화면에서 라이트·다크를 고르면 그 선택이 쿠키로 우선한다
    theme: 'all',
    // 어드민(PRD 11-2, 13-3, 17-2): 첫 화면을 초진접수(접수 상태·공지·접수 글)로 바꾸고 상세를 /admin/intake/{publicId} 에 둔다.
    // 커스텀 뷰는 권한 속성이 없어 각 뷰가 로그인·isActive 를 검사한다(src/components/admin/views/staff-view.tsx).
    // 이 등록은 개발 서버가 (payload)/admin/importMap.js 를 자동 생성해 반영한다(사용자 결정 2026-11-05).
    components: {
      views: {
        dashboard: {
          Component: '/components/admin/views/intake-list-view#IntakeListView',
        },
        intakeDetail: {
          Component:
            '/components/admin/views/intake-detail-view#IntakeDetailView',
          path: '/intake/:id',
        },
        // 원장 전용 관리자 계정 화면(사용자 결정 2026-11-07). 뷰가 원장인지 다시 확인한다
        staffAccounts: {
          Component:
            '/components/admin/views/staff-accounts-view#StaffAccountsView',
          path: '/staff',
        },
        // 2차 어드민 화면(ROADMAP Task 020·024): 홈 첫 화면(홈 사진 포함)·진료시간·내부시설·의료진·상담진·치료 프로그램·자주 묻는 질문. 각 뷰가 역할을 확인한다(content-roles.ts)
        // 일반 공지(사용자 요청 2026-12-23). 초진접수 공지와 같이 활성 직원 모두 쓸 수 있다
        contentNotices: {
          Component: '/components/admin/views/content-views#ContentNoticesView',
          path: '/notices',
        },
        contentHome: {
          Component: '/components/admin/views/content-views#ContentHomeView',
          path: '/home',
        },
        contentHours: {
          Component: '/components/admin/views/content-views#ContentHoursView',
          path: '/hours',
        },
        contentFacilities: {
          Component:
            '/components/admin/views/content-views#ContentFacilitiesView',
          path: '/facilities',
        },
        contentDoctors: {
          Component: '/components/admin/views/content-views#ContentDoctorsView',
          path: '/doctors',
        },
        contentCounselors: {
          Component:
            '/components/admin/views/content-views#ContentCounselorsView',
          path: '/counselors',
        },
        contentPrograms: {
          Component:
            '/components/admin/views/content-views#ContentProgramsView',
          path: '/programs',
        },
        contentFaq: {
          Component: '/components/admin/views/content-views#ContentFaqView',
          path: '/faq',
        },
      },
      afterNavLinks: ['/components/admin/staff-nav-link#StaffNavLink'],
      // 로그아웃 버튼: 로그아웃 뒤 로그인 화면을 새 문서로 불러오고 다른 탭도 함께 내보낸다(admin-logout.tsx)
      logout: { Button: '/components/admin/admin-logout#AdminLogout' },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users,
    Media,
    // 초진 접수 데이터(PRD 12-1). 모두 access 전부 false·GraphQL 없음·메뉴 숨김이다(src/collections/intake-access.ts)
    IntakeRequests,
    IntakeRequestRevisions,
    IntakeRateLimits,
    AuditLogs,
    // 2차 콘텐츠(PRD 12-2, 18장). 기본 화면은 메뉴에서 숨기고 커스텀 화면으로만 고친다(src/collections/content-fields.ts)
    StaffMembers,
    Books,
    Notices,
    Banners,
    Popups,
    Faqs,
  ],
  globals: [
    IntakeSettings,
    ClinicHours,
    ClinicInfo,
    FacilityGallery,
    TreatmentPrograms,
    HomeHero,
  ],
  editor: lexicalEditor(),
  // 비어 있으면 빈 값으로 실행하지 않고 변수 이름을 알리는 오류로 멈춘다 (src/lib/env.ts)
  secret: payloadSecret,
  // 생성 타입(payload-types.ts)은 아직 쓰지 않는다. CLI(마이그레이션)를 돌릴 때마다 만들어져 타입 검사를 깨므로 자동 생성을 끈다
  typescript: {
    autoGenerate: false,
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  // Postgres 어댑터는 Mongo 와 달리 pool 객체로 감싸야 한다 (pool 은 필수 필드)
  db: postgresAdapter({
    pool: {
      connectionString: databaseUrl,
      // pg 기본값은 끝없이 기다린다. DB 가 멈춰 응답하지 않으면 5초 뒤 오류로 끝낸다
      connectionTimeoutMillis: 5000,
    },
  }),
  sharp,
  plugins: [
    // 사진 저장소: Supabase Storage bucket(S3 호환, 사용자 결정 2026-11-17. 그 전에는 Vercel Blob).
    // 설정값(src/lib/media-storage.ts)이 없으면 플러그인이 꺼지고 media 는 로컬 디스크(media/, git 제외)에 저장된다.
    // 로컬 개발·검증은 이 경로다.
    s3Storage({
      enabled: Boolean(mediaStorage),
      bucket: mediaStorage?.bucket ?? 'media',
      config: mediaStorage
        ? {
            endpoint: mediaStorage.endpoint,
            region: mediaStorage.region,
            // Supabase S3 는 경로 방식 주소(<endpoint>/<bucket>/<키>)를 쓴다(Supabase 문서 S3 Authentication)
            forcePathStyle: true,
            credentials: {
              accessKeyId: mediaStorage.accessKeyId,
              secretAccessKey: mediaStorage.secretAccessKey,
            },
            // AWS SDK 기본값은 업로드마다 체크섬 헤더를 붙인다. Supabase S3 는 Content-MD5·체크섬 헤더를
            // 지원하지 않으므로(Supabase 문서 S3 Compatibility) 꼭 필요할 때만 붙인다
            requestChecksumCalculation: 'WHEN_REQUIRED',
            responseChecksumValidation: 'WHEN_REQUIRED',
          }
        : {},
      collections: {
        media: {
          // 공개 화면이 Payload(/api/media/file/...)를 거치지 않고 공개 bucket 주소를 바로 읽게 한다.
          // media 읽기는 원래 공개라 Payload 접근 검사를 건너뛰어도 막을 것이 없다.
          // 기본 주소(<S3 endpoint>/<bucket>/<키>)는 인증이 필요한 S3 주소라 공개 주소로 바꿔 만든다
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) =>
            mediaFileUrl(mediaStorage?.publicUrl ?? '', filename, prefix),
        },
      },
      // 브라우저가 bucket 으로 바로 올린다(Vercel 서버 경유 4.5MB 한도 회피). 서버는 10분짜리 업로드 허가 주소만 내준다.
      // Supabase S3 주소는 모든 출처의 PUT 을 허락한다(CORS, 2026-11-17 확인). 기본 허가 규칙은 "로그인했는가"뿐이라
      // media 쓰기와 같게 활성 원장·관리자만 허가한다
      clientUploads: {
        access: ({ req }) => hasStaffRole(req.user, ['director', 'manager']),
      },
      // 설정이 있을 때만 생기는 prefix·_objectKey 칸을 없을 때도 만들어 로컬·운영 DB 스키마를 같게 둔다
      // (Vercel Blob 때 만든 칸과 같아 마이그레이션이 필요 없다)
      alwaysInsertFields: true,
    }),
  ],
})
