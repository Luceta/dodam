import type { Access, CollectionConfig, Field, GlobalConfig } from 'payload'

import { KST_TIME_PATTERN } from '../lib/kst'
import { httpsUrlValidate } from './content-validation'
import { activeStaffOnly } from './staff-access'

// 2차 콘텐츠 컬렉션·Global(PRD 12-2, 18장)의 공통 조각. 필드 이름·값은 src/lib/content/types.ts 와 같다.
// 직원은 커스텀 화면으로만 고치므로 Payload 기본 화면은 메뉴에서 숨긴다(사용자 확정 2026-11-14, 23-2 확정 29).
// 읽기는 로그인한 활성 직원만 연다. 공개 화면은 서버 코드가 Local API 로 읽고(overrideAccess 기본 true),
// 초안 공지·숨긴 의료진이 REST 로 새지 않게 비로그인 읽기는 막는다.
// 저장 훅: 캐시 만료는 src/lib/content/revalidate.ts, 순서·링크 검사와 contentVersion 은 content-validation.ts(Task 023-4).

export function contentCollectionAccess(
  write: Access,
): NonNullable<CollectionConfig['access']> {
  return { read: activeStaffOnly, create: write, update: write, delete: write }
}

export function contentGlobalAccess(
  write: Access,
): NonNullable<GlobalConfig['access']> {
  return { read: activeStaffOnly, update: write }
}

// Weekday 타입과 같은 값
const weekdayLabels = {
  mon: '월',
  tue: '화',
  wed: '수',
  thu: '목',
  fri: '금',
  sat: '토',
  sun: '일',
} as const

export const weekdayOptions = Object.entries(weekdayLabels).map(
  ([value, label]) => ({ value, label }),
)

/** 월~토(원장 진료 요일·상담 요일은 일요일이 없다) */
export const workdayOptions = weekdayOptions.filter(
  ({ value }) => value !== 'sun',
)

/** 하루 중 시각 "HH:mm"(KstTime). Payload 에 시각 전용 필드가 없어 문자열로 두고 형식만 검사한다 */
export function kstTimeField(name: string, label: string): Field {
  return {
    name,
    label,
    type: 'text',
    validate: (value: unknown) =>
      value == null ||
      value === '' ||
      (typeof value === 'string' && KST_TIME_PATTERN.test(value)) ||
      '시각은 24시간 "HH:mm" 형식으로 입력하세요. 예: 09:30',
  }
}

/** { 이름, 링크 } 목록(NamedLink). 링크는 https 만 받는다 */
export function namedLinksField(name: string, label: string): Field {
  return {
    name,
    label,
    type: 'array',
    fields: [
      { name: 'name', label: '이름', type: 'text', required: true },
      {
        name: 'url',
        label: '링크',
        type: 'text',
        required: true,
        validate: httpsUrlValidate,
      },
    ],
  }
}
