import path from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { buildConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { postgresAdapter } from '@payloadcms/db-postgres'

import { Users } from './collections/Users'
import { Media } from './collections/Media'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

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
  collections: [Users, Media],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  // Postgres 어댑터는 Mongo 와 달리 pool 객체로 감싸야 한다 (pool 은 필수 필드)
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  plugins: [],
})
