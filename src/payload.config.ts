import path from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { buildConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { postgresAdapter } from '@payloadcms/db-postgres'

import { AuditLogs } from './collections/AuditLogs'
import { IntakeRateLimits } from './collections/IntakeRateLimits'
import { IntakeRequestRevisions } from './collections/IntakeRequestRevisions'
import { IntakeRequests } from './collections/IntakeRequests'
import { Media } from './collections/Media'
import { Users } from './collections/Users'
import { IntakeSettings } from './globals/IntakeSettings'
import { getCoreEnv } from './lib/env'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const { payloadSecret, databaseUrl } = getCoreEnv()

export default buildConfig({
  admin: {
    // /admin 로그인에 사용할 auth 컬렉션 지정
    user: Users.slug,
    // 'all' 이면 직원이 직접 고르기 전까지 기기의 화면 설정(라이트/다크)을 자동으로 따른다.
    // 계정 화면에서 라이트·다크를 고르면 그 선택이 쿠키로 우선한다
    theme: 'all',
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
  ],
  globals: [IntakeSettings],
  editor: lexicalEditor(),
  // 비어 있으면 빈 값으로 실행하지 않고 변수 이름을 알리는 오류로 멈춘다 (src/lib/env.ts)
  secret: payloadSecret,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  // Postgres 어댑터는 Mongo 와 달리 pool 객체로 감싸야 한다 (pool 은 필수 필드)
  db: postgresAdapter({
    pool: {
      connectionString: databaseUrl,
    },
  }),
  sharp,
  plugins: [],
})
