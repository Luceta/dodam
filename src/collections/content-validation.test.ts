// 기본 화면 검증(content-validation.ts): https 링크, 진료시간 순서, 팝업 노출 기간, contentVersion 규칙.
import type { PayloadRequest } from 'payload'
import { ValidationError } from 'payload'
import { describe, expect, it } from 'vitest'

import {
  clinicHoursErrors,
  HTTPS_ONLY_MESSAGE,
  httpsUrlValidate,
  isHttpsUrl,
  nextContentVersion,
  popupPeriodErrors,
  popupsBeforeChange,
  stableStringify,
  validateClinicHours,
} from './content-validation'

describe('https 링크', () => {
  it('https 주소만 통과한다', () => {
    expect(isHttpsUrl('https://pf.kakao.com/_PKIls')).toBe(true)
    expect(isHttpsUrl(' https://blog.naver.com/x ')).toBe(true)
    expect(isHttpsUrl('http://blog.naver.com/x')).toBe(false)
    expect(isHttpsUrl('javascript:alert(1)')).toBe(false)
    expect(isHttpsUrl('blog.naver.com')).toBe(false)
    expect(isHttpsUrl('https://')).toBe(false)
  })

  const options = {
    required: false,
    req: { payload: { config: {} }, t: (key: string) => key },
  } as never

  it('필드 검사: 빈 값은 통과(필수 여부는 기본 검사), http 는 한국어 문구', () => {
    expect(httpsUrlValidate(undefined, options)).toBe(true)
    expect(httpsUrlValidate('', options)).toBe(true)
    expect(httpsUrlValidate('https://example.com', options)).toBe(true)
    expect(httpsUrlValidate('http://example.com', options)).toBe(
      HTTPS_ONLY_MESSAGE,
    )
  })

  it('필수 필드가 비면 기본 검사 문구를 그대로 돌려준다', () => {
    const required = {
      required: true,
      req: { payload: { config: {} }, t: (key: string) => key },
    } as never
    expect(httpsUrlValidate('', required)).toBe('validation:required')
  })
})

const weekday = {
  day: 'mon',
  isClosed: false,
  start: '10:00',
  end: '19:00',
  lunchStart: '13:00',
  lunchEnd: '14:30',
}

describe('진료시간 순서', () => {
  it('1차 진료시간(평일 점심 있음, 토 점심 없음, 일 휴진)은 통과한다', () => {
    expect(
      clinicHoursErrors([
        weekday,
        { day: 'sat', isClosed: false, start: '09:00', end: '13:00' },
        { day: 'sun', isClosed: true },
      ]),
    ).toEqual([])
  })

  it('종료가 시작보다 늦지 않으면 오류', () => {
    expect(
      clinicHoursErrors([{ ...weekday, start: '19:00', end: '10:00' }]),
    ).toEqual([
      {
        path: 'weekly.0.end',
        message: '월요일: 종료 시각은 시작 시각보다 늦어야 합니다.',
      },
    ])
    expect(clinicHoursErrors([{ ...weekday, end: '10:00' }])).toHaveLength(1)
  })

  it('진료일에 시작·종료가 비면 오류', () => {
    expect(clinicHoursErrors([{ day: 'tue', isClosed: false }])[0]).toEqual({
      path: 'weekly.0.start',
      message: '화요일: 진료하는 날은 시작·종료 시각을 모두 넣어야 합니다.',
    })
  })

  it('점심 시작 < 점심 종료, 점심은 진료 시간 안', () => {
    expect(
      clinicHoursErrors([
        { ...weekday, lunchStart: '14:30', lunchEnd: '13:00' },
      ])[0]?.path,
    ).toBe('weekly.0.lunchEnd')
    expect(
      clinicHoursErrors([{ ...weekday, lunchStart: '09:00' }])[0]?.message,
    ).toBe('월요일: 점심시간은 진료 시작과 종료 사이에 있어야 합니다.')
    expect(clinicHoursErrors([{ ...weekday, lunchEnd: '19:00' }])).toHaveLength(
      1,
    )
  })

  it('점심 시작·종료 중 하나만 있으면 오류', () => {
    expect(clinicHoursErrors([{ ...weekday, lunchEnd: undefined }])[0]).toEqual(
      {
        path: 'weekly.0.lunchEnd',
        message:
          '월요일: 점심시간은 시작·종료를 모두 넣거나 모두 비워야 합니다.',
      },
    )
  })

  it('휴진 요일은 시각을 보지 않는다. 형식이 틀린 칸은 형식 검사에 맡긴다', () => {
    expect(
      clinicHoursErrors([
        { day: 'sun', isClosed: true, start: '19:00', end: '10:00' },
      ]),
    ).toEqual([])
    expect(clinicHoursErrors([{ ...weekday, start: '9:00' }])).toEqual([])
  })

  it('같은 요일이 두 번이면 오류', () => {
    expect(clinicHoursErrors([weekday, weekday])).toEqual([
      { path: 'weekly.1.day', message: '월요일이 두 번 있습니다.' },
    ])
  })

  it('훅은 오류가 있으면 ValidationError(400)를 던진다', () => {
    const args = {
      data: { weekly: [{ ...weekday, end: '09:00' }] },
      global: { slug: 'clinic-hours' },
      req: { t: (key: string) => key } as unknown as PayloadRequest,
    } as never
    expect(() => validateClinicHours(args)).toThrow(ValidationError)
    try {
      validateClinicHours(args)
    } catch (error) {
      expect((error as ValidationError).status).toBe(400)
    }
    const ok = {
      data: { weekly: [weekday] },
      global: { slug: 'clinic-hours' },
      req: {},
    } as never
    expect(validateClinicHours(ok)).toEqual({ weekly: [weekday] })
  })
})

const body = (text: string) => ({
  root: {
    type: 'root',
    children: [{ type: 'paragraph', children: [{ type: 'text', text }] }],
  },
})

describe('팝업', () => {
  it('노출 종료가 시작보다 앞서면 오류(같은 시각은 통과)', () => {
    expect(
      popupPeriodErrors({
        startsAt: '2026-11-14T00:00:00.000Z',
        endsAt: '2026-11-13T00:00:00.000Z',
      }),
    ).toEqual([
      {
        path: 'endsAt',
        message: '노출 종료는 노출 시작보다 앞설 수 없습니다.',
      },
    ])
    expect(
      popupPeriodErrors({
        startsAt: '2026-11-14T00:00:00.000Z',
        endsAt: '2026-11-14T00:00:00.000Z',
      }),
    ).toEqual([])
    expect(popupPeriodErrors({ startsAt: undefined, endsAt: 'x' })).toEqual([])
  })

  it('만들기는 넘겨받은 contentVersion 을 그대로 둔다', () => {
    expect(
      nextContentVersion({
        operation: 'create',
        data: { body: body('a'), contentVersion: 3 },
      }),
    ).toBe(3)
    expect(
      nextContentVersion({ operation: 'create', data: { body: body('a') } }),
    ).toBeUndefined()
  })

  it('수정은 본문이 바뀌었을 때만 1 올린다', () => {
    const originalDoc = { body: body('a'), contentVersion: 2 }
    expect(
      nextContentVersion({
        operation: 'update',
        data: { body: body('b') },
        originalDoc,
      }),
    ).toBe(3)
    expect(
      nextContentVersion({
        operation: 'update',
        data: { body: body('a') },
        originalDoc,
      }),
    ).toBe(2)
    // 본문을 보내지 않은 부분 수정(예: 켜기만)
    expect(
      nextContentVersion({ operation: 'update', data: {}, originalDoc }),
    ).toBe(2)
    // 본문을 비우는 것도 바뀐 것이다
    expect(
      nextContentVersion({
        operation: 'update',
        data: { body: null },
        originalDoc,
      }),
    ).toBe(3)
  })

  it('수정 요청이 보낸 contentVersion 은 무시한다', () => {
    expect(
      nextContentVersion({
        operation: 'update',
        data: { contentVersion: 99 },
        originalDoc: { body: null, contentVersion: 2 },
      }),
    ).toBe(2)
  })

  it('키 순서만 다른 본문은 같은 본문이다', () => {
    expect(stableStringify({ a: 1, b: { c: 2, d: [1, { e: 3, f: 4 }] } })).toBe(
      stableStringify({ b: { d: [1, { f: 4, e: 3 }], c: 2 }, a: 1 }),
    )
    expect(
      nextContentVersion({
        operation: 'update',
        data: { body: { root: { children: [], type: 'root' } } },
        originalDoc: {
          body: { root: { type: 'root', children: [] } },
          contentVersion: 1,
        },
      }),
    ).toBe(1)
  })

  it('훅: 수정이면 contentVersion 을 바꾸고, 기간이 거꾸로면 400', () => {
    const base = {
      collection: { slug: 'popups' },
      req: { t: (key: string) => key },
    }
    const updated = popupsBeforeChange({
      ...base,
      operation: 'update',
      data: { body: body('b') },
      originalDoc: {
        body: body('a'),
        contentVersion: 1,
        startsAt: '2026-11-01T00:00:00.000Z',
        endsAt: '2026-11-30T00:00:00.000Z',
      },
    } as never)
    expect(updated).toMatchObject({ contentVersion: 2 })

    const created = popupsBeforeChange({
      ...base,
      operation: 'create',
      data: {
        contentVersion: 5,
        startsAt: '2026-11-01T00:00:00.000Z',
        endsAt: '2026-11-30T00:00:00.000Z',
      },
    } as never)
    expect(created).toMatchObject({ contentVersion: 5 })

    expect(() =>
      popupsBeforeChange({
        ...base,
        operation: 'update',
        data: { endsAt: '2026-10-01T00:00:00.000Z' },
        originalDoc: {
          contentVersion: 1,
          startsAt: '2026-11-01T00:00:00.000Z',
          endsAt: '2026-11-30T00:00:00.000Z',
        },
      } as never),
    ).toThrow(ValidationError)
  })
})
