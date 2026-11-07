import { APIError, type CollectionConfig } from 'payload'

import { lockedCollection } from './intake-access'

// 접수 상세 열람 한 줄 기록(PRD 12-3·13-3, F032 1차). 글 내용과 전화번호 해시는 넣지 않는다.
// 쓰기는 Task 016 의 상세 화면이 한다. 조회 화면은 없다.
// 원장이 관리자 계정을 지울 수 있어서(사용자 결정 2026-11-07) 볼 때의 이름·이메일을 함께 남긴다.
// 계정을 지우면 actor 연결만 비고(ON DELETE SET NULL) 누가 봤는지는 actorName·actorEmail 로 남는다.
export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  ...lockedCollection,
  hooks: {
    // 새 기록에는 누가 봤는지(계정·이메일)가 꼭 있어야 한다. actor 를 비울 수 있는 것은 계정을 지운 뒤뿐이다
    beforeChange: [
      ({ data, operation }) => {
        if (operation === 'create' && (!data.actor || !data.actorEmail)) {
          throw new APIError('열람 기록에는 열람한 계정이 필요합니다.', 400)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'occurredAt', type: 'date', required: true },
    {
      name: 'actor',
      type: 'relationship',
      relationTo: 'users',
    },
    { name: 'actorName', type: 'text' },
    { name: 'actorEmail', type: 'text' },
    {
      name: 'request',
      type: 'relationship',
      relationTo: 'intake-requests',
      required: true,
    },
  ],
}
