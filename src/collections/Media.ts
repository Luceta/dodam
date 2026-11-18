import type { CollectionConfig } from 'payload'

import { safeMediaFilename } from '../lib/media-filename'
import { preventDeleteWhenInUse, revalidateMediaReferrers } from './media-usage'
import { directorOrManagerOnly } from './staff-access'

// 사진(PRD 18장 media, F026). 1차 공개 화면은 아직 public/ 정적 파일을 쓰고, 2차(Task 023-5)부터 이 컬렉션을 쓴다.
// 접근(PRD 16장, 사용자 확정 2026-11-14 23-2 확정 29·30): 읽기는 누구나(공개 화면이 사진 주소를 바로 읽는다),
// 올리기·고치기·지우기는 원장·관리자만. 개인정보가 담긴 파일은 올리지 않는다(공개 읽기라서).
// 원장·관리자는 커스텀 화면(Task 024)에서만 사진을 다루므로 기본 메뉴는 계속 숨긴다.
// 저장 위치는 payload.config.ts 의 S3 저장소 플러그인(Supabase Storage bucket)이 정한다(설정이 없으면 로컬 디스크 media/).
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: '사진', plural: '사진' },
  admin: { hidden: true, useAsTitle: 'alt' },
  access: {
    read: () => true,
    create: directorOrManagerOnly,
    update: directorOrManagerOnly,
    delete: directorOrManagerOnly,
  },
  hooks: {
    // 저장 이름을 영문·숫자로 바꾼다(Supabase Storage 는 한글 키를 받지 않는다, src/lib/media-filename.ts).
    // 서버로 파일이 오는 올리기(시드·로컬 디스크)에 적용된다. 브라우저가 bucket 으로 바로 올리는 경우는
    // media-upload.ts 가 미리 같은 규칙으로 바꿔 보내므로 여기서는 이름이 그대로다(두 번 거쳐도 같다)
    beforeOperation: [
      ({ operation, req }) => {
        if ((operation === 'create' || operation === 'update') && req.file)
          req.file.name = safeMediaFilename(req.file.name)
      },
    ],
    // 의료진 사진·홈 사진·내부시설 사진 등에서 쓰는 중이면 지우지 못하게 막고 쓰는 곳을 알려 준다
    beforeDelete: [preventDeleteWhenInUse],
    // 파일을 바꾸거나 설명 글을 고치면 그 사진을 쓰는 화면의 캐시 태그를 만료한다(Task 023-4)
    afterChange: [revalidateMediaReferrers],
  },
  fields: [
    {
      // 스크린리더용 사진 설명 글(필수)
      name: 'alt',
      label: '사진 설명 글',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    // JPG·PNG·WebP 만 받는다(사용자 확정 2026-11-14). 장수 제한은 없다
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
}
