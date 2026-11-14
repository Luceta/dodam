import type { CollectionConfig } from 'payload'

import { revalidateCollectionHooks } from '../lib/content/revalidate'
import { contentCollectionAccess } from './content-fields'
import { httpsUrlValidate } from './content-validation'
import { directorOrManagerOnly } from './staff-access'

// 번역서(PRD 12-2 books, F006). 필드는 types.ts 의 Book 과 같다. 관리 화면은 없다(23-2 확정 29).
// 한 권이 두 원장의 역서이므로 번역자는 책 단위로 한 번만 둔다. 수정은 원장·관리자만(PRD 16장 잠정값).
export const Books: CollectionConfig = {
  slug: 'books',
  labels: { singular: '번역서', plural: '번역서' },
  admin: { hidden: true, useAsTitle: 'title' },
  access: contentCollectionAccess(directorOrManagerOnly),
  // 저장·삭제하면 공개 화면 캐시 태그를 즉시 만료한다(Task 023-4, PRD 19장 F028)
  hooks: revalidateCollectionHooks('books'),
  fields: [
    { name: 'title', label: '제목', type: 'text', required: true },
    // 출간 예정이면 표지가 없을 수 있다
    { name: 'cover', label: '표지', type: 'upload', relationTo: 'media' },
    {
      name: 'translators',
      label: '번역자',
      type: 'relationship',
      relationTo: 'staff-members',
      hasMany: true,
      required: true,
    },
    {
      name: 'status',
      label: '출간 상태',
      type: 'select',
      required: true,
      options: [
        { label: '출간', value: 'published' },
        { label: '출간 예정', value: 'upcoming' },
      ],
    },
    {
      name: 'purchaseUrl',
      label: '판매처 링크',
      type: 'text',
      validate: httpsUrlValidate,
    },
    { name: 'order', label: '표시 순서', type: 'number', required: true },
  ],
}
