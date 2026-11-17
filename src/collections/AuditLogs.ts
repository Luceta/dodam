import { APIError, type CollectionConfig } from 'payload'

import { lockedCollection } from './intake-access'

// 접수 상세 열람 한 줄 기록(PRD 12-3·13-3, F032 1차)과 2차 행위 기록. 글 내용과 전화번호 해시는 넣지 않는다.
// 쓰기는 관리자 초진접수 상세 화면과 병원 답변 서버 액션이 한다(src/lib/intake/admin.ts). 조회 화면은 없다(Task 027).
// 원장이 관리자 계정을 지울 수 있어서(사용자 결정 2026-11-07) 볼 때의 이름·이메일을 함께 남긴다.
// 계정을 지우면 actor 연결만 비고(ON DELETE SET NULL) 누가 봤는지는 actorName·actorEmail 로 남는다.
// 접수 글을 지우면(사용자 요청 2026-11-16: 글마다·전체 삭제) request 연결만 비고 기록은 남는다. 지운 기록에는 건수만 남긴다.
export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  ...lockedCollection,
  hooks: {
    // 새 기록에는 누가 봤는지(계정·이메일)가 꼭 있어야 한다. actor 를 비울 수 있는 것은 계정을 지운 뒤와
    // 작성자 본인이 한 일(작성자 수정·작성자 삭제, 작성자는 계정이 없다)뿐이다
    beforeChange: [
      ({ data, operation }) => {
        const byAuthor =
          data.action === 'author-edit' || data.action === 'author-delete'
        if (
          operation === 'create' &&
          !byAuthor &&
          (!data.actor || !data.actorEmail)
        ) {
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
    // 2차(PRD 18장 audit-logs, F032): 볼 때의 역할과 행위. 1차의 상세 열람 행은 둘 다 비어 있다(확인 필요 46번).
    // 지금 남기는 행위는 원문 열람·수정 이력 열람·상태 변경(병원 답변)이다. 나머지는 Task 027 에서 남긴다
    {
      name: 'actorRole',
      type: 'select',
      options: [
        { label: '원장', value: 'director' },
        { label: '관리자', value: 'manager' },
        { label: '직원', value: 'staff' },
      ],
    },
    {
      name: 'action',
      type: 'select',
      options: [
        { label: '원문 열람', value: 'raw-view' },
        { label: '수정 이력 열람', value: 'revision-view' },
        { label: '작성자 수정', value: 'author-edit' },
        { label: '엑셀 다운로드', value: 'export' },
        { label: '목록 조회', value: 'list-view' },
        { label: '상태 변경', value: 'status-change' },
        { label: '글 삭제', value: 'delete' },
        { label: '전체 삭제', value: 'bulk-delete' },
        { label: '작성자 삭제', value: 'author-delete' },
      ],
    },
    // 비어 있는 것은 글이 지워진 기록이다(전체 삭제는 처음부터 한 글을 가리키지 않는다)
    {
      name: 'request',
      type: 'relationship',
      relationTo: 'intake-requests',
    },
    // 글 삭제·전체 삭제에서 지운 글 수
    { name: 'itemCount', type: 'number' },
  ],
}
