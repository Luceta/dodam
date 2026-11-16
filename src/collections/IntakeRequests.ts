import type { CollectionConfig } from 'payload'

import { lockedCollection } from './intake-access'

// 초진 접수 글(PRD 12-1, F013·F030). 필드는 src/lib/intake/types.ts 의 IntakeRequestStored 와 같다.
// name·residentIdFront7·phone·memo 는 서버 코드가 AES-256-GCM 으로 암호화한 문자열만 저장한다(원문으로는 검색 불가).
// 관리자 목록 찾기는 전화번호 전체(phoneHash)·뒷자리 4자리(phoneLast4Hash)·생년월일(birthDateHash)의 HMAC 으로 한다(protect.ts).
// 내부 숫자 id 는 공개 주소·응답에 내보내지 않고 publicId 만 쓴다.
// 원장·관리자가 관리자 화면에서 글마다 또는 마감 뒤 전체를 지운다(사용자 요청 2026-11-16, src/lib/intake/admin.ts). 수정 이력도 함께 지운다.
export const IntakeRequests: CollectionConfig = {
  slug: 'intake-requests',
  ...lockedCollection,
  fields: [
    {
      name: 'publicId',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    { name: 'title', type: 'text', required: true },
    { name: 'isSecret', type: 'checkbox', required: true, defaultValue: true },
    { name: 'passwordHash', type: 'text', required: true },
    { name: 'receivedAt', type: 'date', required: true },
    { name: 'name', type: 'text', required: true },
    { name: 'residentIdFront7', type: 'text', required: true },
    { name: 'phone', type: 'text', required: true },
    { name: 'phoneHash', type: 'text', required: true, index: true },
    // 사용자 요청 2026-11-16. 새 글·수정 때 requests.ts 가 채운다. 칸이 생기기 전 글은 없다(운영 0건에서 적용, docs/data-model.md)
    { name: 'phoneLast4Hash', type: 'text', index: true },
    { name: 'birthDateHash', type: 'text', index: true },
    // 희망하는 의사의 진료실 번호. 비면 "상관없음"
    { name: 'preferredDoctor', type: 'number' },
    { name: 'memo', type: 'text' },
    { name: 'consentAgreed', type: 'checkbox', required: true },
    { name: 'consentAt', type: 'date', required: true },
    { name: 'consentVersion', type: 'number', required: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'waiting',
      options: [
        { label: '답변대기', value: 'waiting' },
        { label: '답변완료', value: 'answered' },
      ],
    },
    {
      name: 'isDuplicateSuspect',
      type: 'checkbox',
      required: true,
      defaultValue: false,
    },
    // 중복 제출 방지 멱등 키. 같은 키는 한 번만 저장한다
    {
      name: 'submissionKey',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    { name: 'editedAt', type: 'date' },
    { name: 'editCount', type: 'number', required: true, defaultValue: 0 },
    // 병원 답변(사용자 결정 2026-11-14). 답변을 쓰면 status 를 answered, 지우면 waiting 으로 같이 바꾼다(lib/intake/admin.ts).
    // 본문은 암호화한 문자열만 저장한다. 답변한 계정을 지워도 누가 답했는지는 repliedByName 에 남는다(audit-logs 와 같은 방식)
    { name: 'replyBody', type: 'text' },
    { name: 'repliedAt', type: 'date' },
    { name: 'repliedBy', type: 'relationship', relationTo: 'users' },
    { name: 'repliedByName', type: 'text' },
  ],
}
