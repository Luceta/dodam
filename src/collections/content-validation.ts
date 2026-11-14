import {
  ValidationError,
  type CollectionBeforeChangeHook,
  type GlobalBeforeChangeHook,
  type TextFieldSingleValidation,
  type ValidationFieldError,
} from 'payload'
import { text } from 'payload/shared'

import { KST_TIME_PATTERN } from '../lib/kst'

// 2차 콘텐츠의 기본 화면 검증(Task 023-4). 관리 화면(Task 024)과 REST 저장 모두 여기서 막는다.
// - 링크는 https 만(PRD 11-2 병원 기본정보 관리 "링크는 https만 허용")
// - 진료시간 순서(시작 < 점심 시작 < 점심 종료 < 종료)
// - 팝업 노출 종료가 시작보다 앞서면 저장 불가, 본문이 바뀐 수정이면 contentVersion 을 1 올림(PRD 11-2 팝업 관리, 18장)
// 오류 문구는 직원이 읽는 한국어다. 순수 함수와 훅을 나눠 단위 테스트는 순수 함수로 한다.

// ---------------------------------------------------------------------------
// https 링크
// ---------------------------------------------------------------------------

export const HTTPS_ONLY_MESSAGE =
  '링크는 https:// 로 시작하는 주소만 넣을 수 있습니다. 예: https://example.com'

/** https 주소인지(호스트가 있어야 한다). 빈 값은 여기서 판단하지 않는다 */
export function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' && url.hostname !== ''
  } catch {
    return false
  }
}

/** text 필드 기본 검사(필수·길이)를 먼저 하고, 값이 있으면 https 인지 본다 */
export const httpsUrlValidate: TextFieldSingleValidation = (value, options) => {
  const base = text(value, options)
  if (base !== true) return base
  if (value == null || value === '') return true
  return isHttpsUrl(value) || HTTPS_ONLY_MESSAGE
}

// ---------------------------------------------------------------------------
// 진료시간(clinic-hours)
// ---------------------------------------------------------------------------

const weekdayNames: Record<string, string> = {
  mon: '월요일',
  tue: '화요일',
  wed: '수요일',
  thu: '목요일',
  fri: '금요일',
  sat: '토요일',
  sun: '일요일',
}

type ClinicHoursRow = {
  day?: unknown
  isClosed?: unknown
  start?: unknown
  end?: unknown
  lunchStart?: unknown
  lunchEnd?: unknown
}

/** 비었으면 undefined, "HH:mm" 이 아니면 null(형식 오류는 kstTimeField 가 이미 알린다) */
function timeOf(value: unknown): string | null | undefined {
  if (value == null || value === '') return undefined
  return typeof value === 'string' && KST_TIME_PATTERN.test(value)
    ? value
    : null
}

/**
 * 요일별 진료시간의 순서 오류를 모은다. "HH:mm" 은 글자 비교가 시각 비교와 같다.
 * 휴진 요일은 시각을 보지 않는다(공개 화면이 휴진으로만 보인다). 같은 요일이 두 번 있어도 오류다.
 */
export function clinicHoursErrors(weekly: unknown): ValidationFieldError[] {
  if (!Array.isArray(weekly)) return []
  const errors: ValidationFieldError[] = []
  const seen = new Set<unknown>()
  weekly.forEach((raw: ClinicHoursRow, index) => {
    const row = raw ?? {}
    const name = weekdayNames[String(row.day)] ?? `${index + 1}번째 줄`
    const at = (field: string) => `weekly.${index}.${field}`
    if (seen.has(row.day)) {
      errors.push({ path: at('day'), message: `${name}이 두 번 있습니다.` })
    }
    seen.add(row.day)
    if (row.isClosed === true) return

    const start = timeOf(row.start)
    const end = timeOf(row.end)
    const lunchStart = timeOf(row.lunchStart)
    const lunchEnd = timeOf(row.lunchEnd)
    // 형식이 틀린 칸이 있으면 순서는 보지 않는다
    if ([start, end, lunchStart, lunchEnd].includes(null)) return

    if (!start || !end) {
      errors.push({
        path: at(start ? 'end' : 'start'),
        message: `${name}: 진료하는 날은 시작·종료 시각을 모두 넣어야 합니다.`,
      })
      return
    }
    if (start >= end) {
      errors.push({
        path: at('end'),
        message: `${name}: 종료 시각은 시작 시각보다 늦어야 합니다.`,
      })
      return
    }
    if (!lunchStart !== !lunchEnd) {
      errors.push({
        path: at(lunchStart ? 'lunchEnd' : 'lunchStart'),
        message: `${name}: 점심시간은 시작·종료를 모두 넣거나 모두 비워야 합니다.`,
      })
      return
    }
    if (lunchStart && lunchEnd) {
      if (lunchStart >= lunchEnd) {
        errors.push({
          path: at('lunchEnd'),
          message: `${name}: 점심 종료 시각은 점심 시작 시각보다 늦어야 합니다.`,
        })
      } else if (lunchStart <= start || lunchEnd >= end) {
        errors.push({
          path: at('lunchStart'),
          message: `${name}: 점심시간은 진료 시작과 종료 사이에 있어야 합니다.`,
        })
      }
    }
  })
  return errors
}

export const validateClinicHours: GlobalBeforeChangeHook = ({
  data,
  global,
  req,
}) => {
  const errors = clinicHoursErrors(data?.weekly)
  if (errors.length > 0) {
    throw new ValidationError({ global: global.slug, errors, req })
  }
  return data
}

// ---------------------------------------------------------------------------
// 팝업(popups)
// ---------------------------------------------------------------------------

/** 노출 종료가 시작보다 앞서는지. 날짜를 읽을 수 없으면 판단하지 않는다(필수·형식은 date 필드가 본다) */
export function popupPeriodErrors(data: {
  startsAt?: unknown
  endsAt?: unknown
}): ValidationFieldError[] {
  const start = Date.parse(String(data.startsAt ?? ''))
  const end = Date.parse(String(data.endsAt ?? ''))
  if (Number.isNaN(start) || Number.isNaN(end) || end >= start) return []
  return [
    {
      path: 'endsAt',
      message: '노출 종료는 노출 시작보다 앞설 수 없습니다.',
    },
  ]
}

/** 키 순서와 상관없이 같은 값이면 같은 문자열(서식 텍스트 본문 비교용) */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    return `{${entries
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`)
      .join(',')}}`
  }
  return JSON.stringify(value ?? null)
}

/**
 * 저장할 contentVersion. 방문자의 "다시 보지 않기" 기록은 (팝업 id, 버전)이라 본문이 바뀌면 다시 보이게 한다.
 * - 만들기: 넘겨받은 값을 그대로 둔다(시드가 코드 데이터 값을 넣는다. 없으면 필드 기본값 1)
 * - 수정: 요청이 보낸 값은 무시하고 원래 값을 지킨다. 본문이 바뀌었을 때만 1 올린다
 */
export function nextContentVersion(args: {
  operation: 'create' | 'update'
  data: { body?: unknown; contentVersion?: unknown }
  originalDoc?: { body?: unknown; contentVersion?: unknown }
}): unknown {
  const { operation, data, originalDoc } = args
  if (operation === 'create') return data.contentVersion
  const previous = Number(originalDoc?.contentVersion)
  const current = Number.isInteger(previous) && previous > 0 ? previous : 1
  const nextBody = 'body' in data ? data.body : originalDoc?.body
  const changed =
    stableStringify(nextBody ?? null) !==
    stableStringify(originalDoc?.body ?? null)
  return changed ? current + 1 : current
}

export const popupsBeforeChange: CollectionBeforeChangeHook = ({
  collection,
  data,
  operation,
  originalDoc,
  req,
}) => {
  const merged = { ...originalDoc, ...data }
  const errors = popupPeriodErrors(merged)
  if (errors.length > 0) {
    throw new ValidationError({ collection: collection.slug, errors, req })
  }
  if (operation === 'update') {
    data.contentVersion = nextContentVersion({ operation, data, originalDoc })
  }
  return data
}
