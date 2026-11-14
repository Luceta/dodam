// 사용 중인 사진 삭제 막기(media-usage.ts)의 순수 함수: 필드 경로 찾기, 참조 세기, 오류 문구.
import type { FlattenedField } from 'payload'
import { describe, expect, it } from 'vitest'

import {
  countReferences,
  findUploadPaths,
  formatMediaInUseMessage,
} from './media-usage'

const fields = [
  { name: 'name', type: 'text' },
  { name: 'photo', type: 'upload', relationTo: 'media' },
  { name: 'file', type: 'upload', relationTo: 'documents' },
  {
    name: 'items',
    type: 'array',
    flattenedFields: [
      { name: 'photo', type: 'upload', relationTo: 'media' },
      { name: 'caption', type: 'text' },
    ],
  },
  {
    name: 'meta',
    type: 'group',
    flattenedFields: [{ name: 'image', type: 'upload', relationTo: 'media' }],
  },
] as unknown as FlattenedField[]

describe('findUploadPaths', () => {
  it('media 를 가리키는 upload 필드만 배열·그룹 안까지 찾는다', () => {
    expect(findUploadPaths(fields, 'media')).toEqual([
      ['photo'],
      ['items', 'photo'],
      ['meta', 'image'],
    ])
  })

  it('해당 필드가 없으면 빈 목록', () => {
    expect(findUploadPaths(fields, 'nothing')).toEqual([])
  })
})

describe('countReferences', () => {
  const data = {
    items: [
      { photo: 7, caption: 'a' },
      { photo: { id: 7 }, caption: 'b' },
      { photo: 8, caption: 'c' },
      { photo: null, caption: 'd' },
    ],
  }

  it('배열 항목마다 같은 id 를 센다(id 그대로와 채운 문서 모두)', () => {
    expect(countReferences(data, ['items', 'photo'], 7)).toBe(2)
    expect(countReferences(data, ['items', 'photo'], '8')).toBe(1)
  })

  it('없는 경로·빈 값은 0', () => {
    expect(countReferences(data, ['nope', 'photo'], 7)).toBe(0)
    expect(countReferences(null, ['items', 'photo'], 7)).toBe(0)
  })
})

describe('formatMediaInUseMessage', () => {
  it('쓰는 곳과 문서 이름을 적는다', () => {
    expect(
      formatMediaInUseMessage([
        { label: '의료진·상담진', titles: ['홍길동'], count: 1 },
        { label: '내부시설 사진', titles: [], count: 2 },
      ]),
    ).toBe(
      '이 사진은 의료진·상담진(홍길동), 내부시설 사진(2곳)에서 쓰고 있어 지울 수 없습니다. 그곳에서 사진을 바꾸거나 뺀 뒤 다시 지워 주세요.',
    )
  })

  it('이름이 많으면 3개까지 적고 나머지는 외 N곳', () => {
    expect(
      formatMediaInUseMessage([
        { label: '홈 사진', titles: ['접수대', '대기실', '복도'], count: 5 },
      ]),
    ).toContain('홈 사진(접수대, 대기실, 복도 외 2곳)')
  })
})
