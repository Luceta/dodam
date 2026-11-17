import type { CollectionConfig } from 'payload'

import { revalidateCollectionHooks } from '../lib/content/revalidate'
import { contentCollectionAccess } from './content-fields'
import { directorOrManagerOnly } from './staff-access'

// 자주 묻는 질문(PRD 12-2 faqs, F017·F035 채택 [사용자 확정 2026-11-14]). 필드는 types.ts 의 Faq 와 같다.
// 역할별 권한은 근거가 없어(확인 필요 58번) 잠정으로 원장·관리자만 고치게 둔다. 직원에게 열지는 사용자 결정이다.
export const Faqs: CollectionConfig = {
  slug: 'faqs',
  labels: { singular: '자주 묻는 질문', plural: '자주 묻는 질문' },
  admin: { hidden: true, useAsTitle: 'question' },
  access: contentCollectionAccess(directorOrManagerOnly),
  // 저장·삭제하면 공개 화면 캐시 태그를 즉시 만료한다(Task 023-4, PRD 19장 F028)
  hooks: revalidateCollectionHooks('faqs'),
  fields: [
    { name: 'question', label: '질문', type: 'text', required: true },
    { name: 'answer', label: '답', type: 'textarea', required: true },
    // 순서 변경 화면은 없다(확인 필요 50번). 새 질문은 화면이 마지막 순서로 넣는다
    { name: 'order', label: '표시 순서', type: 'number', required: true },
  ],
}
