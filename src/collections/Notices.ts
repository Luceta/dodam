import type { CollectionConfig } from 'payload'

import { revalidateCollectionHooks } from '../lib/content/revalidate'
import { activeStaffOnly } from './staff-access'
import { contentCollectionAccess } from './content-fields'

// 공지사항(PRD 12-2 notices, F012·F013·F016). 필드는 types.ts 의 Notice 와 같고 본문만 서식 텍스트(Lexical)다.
// 2차 어드민에서 직원이 쓰는 공지는 초진접수뿐이라(사용자 확정 2026-11-13) 구분 기본값을 초진접수로 둔다.
// 게시 상태가 아니거나 게시일이 미래면 공개 주소는 404 다(판단은 공개 화면 코드). 수정은 원장·관리자·직원(PRD 16장 잠정값).
export const Notices: CollectionConfig = {
  slug: 'notices',
  labels: { singular: '공지사항', plural: '공지사항' },
  admin: { hidden: true, useAsTitle: 'title' },
  access: contentCollectionAccess(activeStaffOnly),
  // 저장·삭제하면 공개 화면 캐시 태그를 즉시 만료한다(Task 023-4, PRD 19장 F028)
  hooks: revalidateCollectionHooks('notices'),
  fields: [
    { name: 'title', label: '제목', type: 'text', required: true },
    // 1차 공지 중 본문이 없는 글이 있어 필수로 두지 않는다
    { name: 'body', label: '본문', type: 'richText' },
    {
      name: 'category',
      label: '구분',
      type: 'select',
      required: true,
      defaultValue: 'intake',
      options: [
        { label: '일반', value: 'general' },
        { label: '초진접수', value: 'intake' },
      ],
    },
    {
      name: 'isPinned',
      label: '상단 고정',
      type: 'checkbox',
      required: true,
      defaultValue: false,
    },
    {
      name: 'status',
      label: '게시 상태',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: '초안', value: 'draft' },
        { label: '게시', value: 'published' },
      ],
    },
    // Payload date 는 UTC 로 저장한다. 한국 날짜 변환은 표시·비교 때만 한다(PRD 19장, src/lib/kst.ts)
    { name: 'publishedAt', label: '게시일', type: 'date', required: true },
  ],
}
