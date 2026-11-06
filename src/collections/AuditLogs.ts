import type { CollectionConfig } from 'payload'

import { lockedCollection } from './intake-access'

// 접수 상세 열람 한 줄 기록(PRD 12-3·13-3, F032 1차). 글 내용과 전화번호 해시는 넣지 않는다.
// 쓰기는 Task 016 의 상세 화면이 한다. 조회 화면은 없다.
export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  ...lockedCollection,
  fields: [
    { name: 'occurredAt', type: 'date', required: true },
    {
      name: 'actor',
      type: 'relationship',
      relationTo: 'users',
      required: true,
    },
    {
      name: 'request',
      type: 'relationship',
      relationTo: 'intake-requests',
      required: true,
    },
  ],
}
