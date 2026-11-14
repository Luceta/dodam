import type { CollectionConfig } from 'payload'

import { revalidateCollectionHooks } from '../lib/content/revalidate'
import { contentCollectionAccess } from './content-fields'
import { directorOrManagerOnly } from './staff-access'

// 홈 사진(PRD 12-2 banners, F003). 필드는 types.ts 의 Banner 와 같다. 수정은 원장·관리자(PRD 16장, 사용자 확정 2026-11-14 23-2 확정 30).
export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: '홈 사진', plural: '홈 사진' },
  admin: { hidden: true, useAsTitle: 'locationLabel' },
  access: contentCollectionAccess(directorOrManagerOnly),
  // 저장·삭제하면 공개 화면 캐시 태그를 즉시 만료한다(Task 023-4, PRD 19장 F028)
  hooks: revalidateCollectionHooks('banners'),
  fields: [
    {
      name: 'image',
      label: '사진',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    // 예: 접수대
    {
      name: 'locationLabel',
      label: '위치 이름',
      type: 'text',
      required: true,
    },
    { name: 'order', label: '표시 순서', type: 'number', required: true },
    {
      name: 'isVisible',
      label: '노출',
      type: 'checkbox',
      required: true,
      defaultValue: true,
    },
  ],
}
