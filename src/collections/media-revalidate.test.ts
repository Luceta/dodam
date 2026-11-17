// 사진을 바꾸면 그 사진을 쓰는 컬렉션·Global 의 캐시 태그를 만료한다(media-usage.ts revalidateMediaReferrers).
import type { FlattenedField, PayloadRequest } from 'payload'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }))
vi.mock('next/cache', () => ({ revalidateTag }))

import { contentTags } from '../lib/content/tags'
import { findMediaReferrerSlugs, revalidateMediaReferrers } from './media-usage'

const photo = [
  { name: 'photo', type: 'upload', relationTo: 'media' },
] as unknown as FlattenedField[]

// 7번 사진은 의료진과 내부시설에서, 8번 사진은 아무 데서도 쓰지 않는다
function fakeReq(context: Record<string, unknown> = {}) {
  const count = vi.fn(
    async ({ collection, where }: { collection: string; where: unknown }) => ({
      totalDocs:
        collection === 'staff-members' && JSON.stringify(where).includes('7')
          ? 1
          : 0,
    }),
  )
  const payload = {
    config: {
      collections: [
        { slug: 'staff-members', flattenedFields: photo },
        { slug: 'banners', flattenedFields: photo },
        { slug: 'users', flattenedFields: [] },
      ],
      globals: [
        {
          slug: 'facility-gallery',
          flattenedFields: [
            { name: 'items', type: 'array', flattenedFields: photo },
          ],
        },
      ],
    },
    count,
    findGlobal: vi.fn(async () => ({ items: [{ photo: 7 }] })),
    logger: { warn: vi.fn() },
  }
  return { req: { context, payload } as unknown as PayloadRequest, count }
}

beforeEach(() => revalidateTag.mockReset())

describe('findMediaReferrerSlugs', () => {
  it('사진을 쓰는 컬렉션·Global slug 만 돌려준다', async () => {
    const { req } = fakeReq()
    expect(await findMediaReferrerSlugs(req, 7)).toEqual([
      'staff-members',
      'facility-gallery',
    ])
    expect(await findMediaReferrerSlugs(req, 8)).toEqual([])
  })
})

describe('revalidateMediaReferrers', () => {
  it('수정이면 쓰는 쪽 태그를 만료한다', async () => {
    const { req } = fakeReq()
    const doc = { id: 7 }
    const result = await revalidateMediaReferrers({
      doc,
      operation: 'update',
      req,
    } as never)
    expect(result).toBe(doc)
    expect(revalidateTag.mock.calls).toEqual([
      [contentTags.staffMembers, { expire: 0 }],
      [contentTags.facilityGallery, { expire: 0 }],
    ])
  })

  it('새로 올린 사진·시드(skipRevalidate)는 찾지도 만료하지도 않는다', async () => {
    const created = fakeReq()
    await revalidateMediaReferrers({
      doc: { id: 7 },
      operation: 'create',
      req: created.req,
    } as never)
    const seeded = fakeReq({ skipRevalidate: true })
    await revalidateMediaReferrers({
      doc: { id: 7 },
      operation: 'update',
      req: seeded.req,
    } as never)
    expect(created.count).not.toHaveBeenCalled()
    expect(seeded.count).not.toHaveBeenCalled()
    expect(revalidateTag).not.toHaveBeenCalled()
  })
})
