import type { CollectionConfig } from 'payload'

import { lockedCollection } from './intake-access'

// 글 비밀번호 시도 제한(PRD 12-1·13-1, 잠정). 서버리스 인스턴스끼리 공유되도록 DB 에 둔다.
// key 는 (publicId, 접속 IP 의 HMAC)이고 IP 평문은 저장하지 않는다. 지난 행 정리 방식은 확인 필요 12번.
export const IntakeRateLimits: CollectionConfig = {
  slug: 'intake-rate-limits',
  ...lockedCollection,
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true },
    { name: 'failCount', type: 'number', required: true, defaultValue: 0 },
    { name: 'windowStartedAt', type: 'date', required: true },
    { name: 'lockedUntil', type: 'date' },
  ],
}
