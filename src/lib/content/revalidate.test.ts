// 저장·삭제 훅의 캐시 태그 만료(revalidate.ts): 컬렉션·Global 별 태그, skipRevalidate 건너뜀, 요청 밖 예외 삼킴.
import type { PayloadRequest } from "payload"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }))
vi.mock("next/cache", () => ({ revalidateTag }))

import { ClinicHours } from "@/globals/ClinicHours"
import { ClinicInfo } from "@/globals/ClinicInfo"
import { FacilityGallery } from "@/globals/FacilityGallery"
import { HomeHero } from "@/globals/HomeHero"
import { TreatmentPrograms } from "@/globals/TreatmentPrograms"
import { Banners } from "@/collections/Banners"
import { Books } from "@/collections/Books"
import { Faqs } from "@/collections/Faqs"
import { Notices } from "@/collections/Notices"
import { Popups } from "@/collections/Popups"
import { StaffMembers } from "@/collections/StaffMembers"

import {
  revalidateContent,
  tagForSlug,
  tagsForChange,
  tagsForDelete,
} from "./revalidate"
import { contentTags } from "./tags"

const warn = vi.fn()

function fakeReq(context: Record<string, unknown> = {}) {
  return { context, payload: { logger: { warn } } } as unknown as PayloadRequest
}

beforeEach(() => {
  revalidateTag.mockReset()
  warn.mockReset()
})

describe("태그 대응", () => {
  it("저장은 자기 태그만 만료한다", () => {
    expect(tagsForChange("staff-members")).toEqual([contentTags.staffMembers])
    expect(tagsForChange("books")).toEqual([contentTags.books])
    expect(tagsForChange("notices")).toEqual([contentTags.notices])
    expect(tagsForChange("banners")).toEqual([contentTags.banners])
    expect(tagsForChange("popups")).toEqual([contentTags.popups])
    expect(tagsForChange("faqs")).toEqual([contentTags.faqs])
    expect(tagsForChange("clinic-hours")).toEqual([contentTags.clinicHours])
    expect(tagsForChange("clinic-info")).toEqual([contentTags.clinicInfo])
    expect(tagsForChange("facility-gallery")).toEqual([
      contentTags.facilityGallery,
    ])
    expect(tagsForChange("home-hero")).toEqual([contentTags.homeHero])
  })

  it("지우기는 외래 키로 함께 바뀌는 태그도 만료한다", () => {
    expect(tagsForDelete("staff-members")).toEqual([
      contentTags.staffMembers,
      contentTags.books,
    ])
    expect(tagsForDelete("notices")).toEqual([
      contentTags.notices,
      contentTags.popups,
    ])
    expect(tagsForDelete("banners")).toEqual([contentTags.banners])
    expect(tagsForDelete("books")).toEqual([contentTags.books])
  })

  it("콘텐츠가 아닌 slug 는 태그가 없다", () => {
    expect(tagForSlug("staff-members")).toBe(contentTags.staffMembers)
    expect(tagForSlug("facility-gallery")).toBe(contentTags.facilityGallery)
    expect(tagForSlug("users")).toBeUndefined()
    expect(tagForSlug("toString")).toBeUndefined()
  })
})

describe("revalidateContent", () => {
  it("태그마다 { expire: 0 } 으로 한 번씩 만료한다(중복 제거)", () => {
    const done = revalidateContent(["a", "b", "a"], fakeReq())
    expect(done).toEqual(["a", "b"])
    expect(revalidateTag.mock.calls).toEqual([
      ["a", { expire: 0 }],
      ["b", { expire: 0 }],
    ])
  })

  it("context.skipRevalidate 면 부르지 않는다", () => {
    expect(revalidateContent(["a"], fakeReq({ skipRevalidate: true }))).toEqual(
      [],
    )
    expect(revalidateTag).not.toHaveBeenCalled()
  })

  it("요청 밖 예외는 삼키고 경고만 남긴 채 다음 태그를 계속한다", () => {
    revalidateTag.mockImplementationOnce(() => {
      throw new Error(
        'Invariant: static generation store missing in revalidateTag("a")',
      )
    })
    expect(() => revalidateContent(["a", "b"], fakeReq())).not.toThrow()
    expect(revalidateTag).toHaveBeenCalledTimes(2)
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it("logger 가 없어도 예외를 던지지 않는다", () => {
    revalidateTag.mockImplementation(() => {
      throw new Error("x")
    })
    expect(() =>
      revalidateContent(["a"], { context: {} } as unknown as PayloadRequest),
    ).not.toThrow()
  })
})

describe("설정에 연결된 훅", () => {
  const collections = [
    [StaffMembers, [contentTags.staffMembers], [contentTags.books]],
    [Books, [contentTags.books], []],
    [Notices, [contentTags.notices], [contentTags.popups]],
    [Banners, [contentTags.banners], []],
    [Popups, [contentTags.popups], []],
    [Faqs, [contentTags.faqs], []],
  ] as const

  it.each(collections)(
    "$slug: afterChange·afterDelete 가 태그를 만료한다",
    async (config, changeTags, deleteExtra) => {
      const doc = { id: 1 }
      const args = { doc, req: fakeReq() } as never
      for (const hook of config.hooks?.afterChange ?? []) await hook(args)
      expect(revalidateTag.mock.calls.map(([tag]) => tag)).toEqual(changeTags)
      revalidateTag.mockReset()
      for (const hook of config.hooks?.afterDelete ?? []) await hook(args)
      expect(revalidateTag.mock.calls.map(([tag]) => tag)).toEqual([
        ...changeTags,
        ...deleteExtra,
      ])
    },
  )

  it.each([
    [ClinicHours, contentTags.clinicHours],
    [ClinicInfo, contentTags.clinicInfo],
    [FacilityGallery, contentTags.facilityGallery],
    [TreatmentPrograms, contentTags.treatmentPrograms],
    [HomeHero, contentTags.homeHero],
  ] as const)("$slug: afterChange 가 태그를 만료한다", async (config, tag) => {
    const doc = { id: 1 }
    for (const hook of config.hooks?.afterChange ?? []) {
      expect(await hook({ doc, req: fakeReq() } as never)).toBe(doc)
    }
    expect(revalidateTag.mock.calls).toEqual([[tag, { expire: 0 }]])
  })

  it("시드(skipRevalidate)로 저장하면 훅이 만료하지 않는다", async () => {
    const args = {
      doc: { id: 1 },
      req: fakeReq({ skipRevalidate: true }),
    } as never
    for (const hook of Banners.hooks?.afterChange ?? []) await hook(args)
    for (const hook of ClinicInfo.hooks?.afterChange ?? []) await hook(args)
    expect(revalidateTag).not.toHaveBeenCalled()
  })
})
