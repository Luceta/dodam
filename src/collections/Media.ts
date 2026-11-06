import type { CollectionConfig } from 'payload'

import { activeStaffOnly } from './staff-access'

// 파일(Payload 기본 업로드). 1차 공개 화면의 사진은 public/ 정적 파일이라 이 컬렉션을 쓰지 않는다.
// 2차(F026)까지는 메뉴에서 숨기고, 읽기는 로그인한 활성 직원만, 올리기·고치기·지우기는 막는다(PRD 13-3).
export const Media: CollectionConfig = {
  slug: 'media',
  admin: { hidden: true },
  access: {
    read: activeStaffOnly,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: true,
}
