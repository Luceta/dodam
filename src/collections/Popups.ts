import type { CollectionConfig } from 'payload'

import { revalidateCollectionHooks } from '../lib/content/revalidate'
import { contentCollectionAccess } from './content-fields'
import { popupsBeforeChange } from './content-validation'
import { directorOrManagerOnly } from './staff-access'

// 팝업(PRD 12-2 popups, F004). 필드는 types.ts 의 Popup 과 같고 본문만 서식 텍스트(Lexical)다.
// 본문이 바뀐 수정이면 contentVersion 을 1 올리고, 노출 종료가 시작보다 앞서면 막는다(content-validation.ts).
// 수정은 원장·관리자(PRD 16장, 사용자 확정 2026-11-14 23-2 확정 30).
export const Popups: CollectionConfig = {
  slug: 'popups',
  labels: { singular: '팝업', plural: '팝업' },
  admin: { hidden: true, useAsTitle: 'title' },
  access: contentCollectionAccess(directorOrManagerOnly),
  hooks: {
    beforeChange: [popupsBeforeChange],
    // 저장·삭제하면 공개 화면 캐시 태그를 즉시 만료한다(Task 023-4, PRD 19장 F028)
    ...revalidateCollectionHooks('popups'),
  },
  fields: [
    { name: 'title', label: '제목', type: 'text', required: true },
    { name: 'body', label: '본문', type: 'richText' },
    {
      name: 'linkNotice',
      label: '"공지 전체 보기" 연결 공지',
      type: 'relationship',
      relationTo: 'notices',
    },
    // 노출 기간은 한 시점이라 날짜·시각을 함께 고른다. 저장은 UTC(PRD 19장)
    {
      name: 'startsAt',
      label: '노출 시작',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'endsAt',
      label: '노출 종료',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'isActive',
      label: '켜기',
      type: 'checkbox',
      required: true,
      defaultValue: false,
    },
    // 켜진 팝업 중 1위 하나만 홈에 표시한다
    { name: 'priority', label: '우선순위', type: 'number', required: true },
    {
      name: 'allowHideToday',
      label: '"오늘 하루 보지 않기" 버튼',
      type: 'checkbox',
      required: true,
      defaultValue: true,
    },
    {
      name: 'allowHideForever',
      label: '"이 공지 다시 보지 않기" 버튼',
      type: 'checkbox',
      required: true,
      defaultValue: true,
    },
    {
      name: 'contentVersion',
      label: '본문 버전',
      type: 'number',
      required: true,
      defaultValue: 1,
      admin: { readOnly: true },
    },
  ],
}
