import type { CollectionConfig } from 'payload'

import { revalidateCollectionHooks } from '../lib/content/revalidate'
import { contentCollectionAccess, workdayOptions } from './content-fields'
import { directorOrManagerOnly } from './staff-access'

// 의료진·상담진(PRD 12-2 staff-members, F003·F005·F007·F013). 필드는 src/lib/content/types.ts 의 StaffMember 와 같다.
// 다른 점: 상담 요일은 문구(schedule) 대신 월~토 켜고 끄기(counselingDays)로 저장하고, 공개 화면 문구·요일 표는
// 이 값에서 만든다(사용자 확정 2026-11-14, 23-2 확정 29). 심리검사 담당 여부는 상담진 한 명 단위 체크(offersTesting)다.
// 수정은 원장·관리자만(PRD 16장 잠정값).
export const StaffMembers: CollectionConfig = {
  slug: 'staff-members',
  labels: { singular: '의료진·상담진', plural: '의료진·상담진' },
  admin: { hidden: true, useAsTitle: 'name' },
  access: contentCollectionAccess(directorOrManagerOnly),
  // 저장·삭제하면 공개 화면 캐시 태그를 즉시 만료한다(Task 023-4, PRD 19장 F028)
  hooks: revalidateCollectionHooks('staff-members'),
  fields: [
    {
      name: 'kind',
      label: '구분',
      type: 'select',
      required: true,
      options: [
        { label: '의사', value: 'doctor' },
        { label: '상담', value: 'counselor' },
      ],
    },
    { name: 'name', label: '이름', type: 'text', required: true },
    // 원장, 임상심리사, 상담심리사
    { name: 'title', label: '직함', type: 'text', required: true },
    { name: 'roomNumber', label: '진료실 번호(의사)', type: 'number' },
    {
      name: 'photo',
      label: '사진',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    { name: 'summary', label: '한 줄 약력', type: 'text', required: true },
    {
      name: 'careers',
      label: '약력',
      type: 'array',
      fields: [
        {
          name: 'category',
          label: '구분',
          type: 'select',
          required: true,
          options: [
            { label: '학력·수련', value: 'education' },
            { label: '경력', value: 'career' },
            { label: '학회·자격·연수', value: 'affiliation' },
            { label: '수상·논문', value: 'award' },
          ],
        },
        { name: 'content', label: '내용', type: 'textarea', required: true },
      ],
    },
    {
      // 원장별 진료 요일(의사). 병원 "진료 일정안내" 표 기준 월~토
      name: 'weeklySchedule',
      label: '진료 요일',
      type: 'array',
      maxRows: 6,
      fields: [
        {
          name: 'day',
          label: '요일',
          type: 'select',
          required: true,
          options: workdayOptions,
        },
        {
          name: 'status',
          label: '진료',
          type: 'select',
          required: true,
          options: [
            { label: '진료', value: 'open' },
            { label: '오전만', value: 'morningOnly' },
            // 사용자 요청 2026-12-15. DB enum 값은 마이그레이션 20261215_*_afternoon_only 가 더한다
            { label: '오후만', value: 'afternoonOnly' },
            { label: '휴진', value: 'closed' },
          ],
        },
      ],
    },
    {
      // 상담 요일(상담). 켠 요일만 담는다
      name: 'counselingDays',
      label: '상담 요일',
      type: 'select',
      hasMany: true,
      options: workdayOptions,
    },
    {
      // 켜면 공개 화면에서 상담 요일을 "검사·상담"으로, 끄면 "상담"으로 보인다(현재 counseling-schedule.ts 의 services)
      name: 'offersTesting',
      label: '심리검사 담당',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      // 진료실별 초진 접수 마감(원장, 사용자 결정 2026-12-22). 켜면 환자 글쓰기에서 이 진료실을 고를 수 없고
      // 누르면 아래 문구가 안내창에 뜬다. 관리자 초진접수 화면(/admin)에서 바꾼다. 전체 접수 마감(intake-settings)이 우선이다
      name: 'intakeClosed',
      label: '접수 마감',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      // 마감 안내 문구(여러 줄). 열린 진료실에도 미리 써 둘 수 있다. 비우면 "{n}진료실 접수가 마감되었습니다." 한 줄
      name: 'intakeClosedNotice',
      label: '마감 안내 문구',
      type: 'textarea',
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
