import type { CollectionConfig } from 'payload'

import { lockedCollection } from './intake-access'

// 초진 접수 글 수정 이력(PRD 12-1, F013). 수정 전 내용을 합쳐 암호화한 값만 둔다. 삭제하지 않는다.
export const IntakeRequestRevisions: CollectionConfig = {
  slug: 'intake-request-revisions',
  ...lockedCollection,
  fields: [
    {
      name: 'request',
      type: 'relationship',
      relationTo: 'intake-requests',
      required: true,
      index: true,
    },
    { name: 'editedAt', type: 'date', required: true },
    { name: 'previousContent', type: 'text', required: true },
  ],
}
