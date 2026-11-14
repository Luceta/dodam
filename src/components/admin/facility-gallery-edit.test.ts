// 내부시설 목록 편집 순수 함수(facility-gallery-edit.ts)
import { describe, expect, it } from "vitest"

import type { AdminFacilityZone } from "./content-types"
import {
  appendFacilityPhoto,
  checkFacilityPhotoInput,
  focusAfterRemove,
  placeBeside,
  removeFacilityPhoto,
  toFacilityGalleryItems,
} from "./facility-gallery-edit"

const photo = (id: string, mediaId: number | null, caption = id) => ({
  id,
  mediaId,
  photo: { src: `/api/media/file/${id}.jpg`, alt: caption },
  caption,
})

const zones: AdminFacilityZone[] = [
  {
    zone: "reception",
    label: "접수·대기실",
    photos: [photo("a", 1), photo("b", 2)],
  },
  { zone: "clinicRoom", label: "진료실", photos: [photo("c", 3)] },
  { zone: "testingRoom", label: "검사실", photos: [] },
]

describe("appendFacilityPhoto / removeFacilityPhoto", () => {
  it("고른 구역 끝에만 붙이고 원래 배열은 그대로 둔다", () => {
    const next = appendFacilityPhoto(zones, "clinicRoom", photo("n", 9))
    expect(next[1].photos.map((p) => p.id)).toEqual(["c", "n"])
    expect(next[0]).toBe(zones[0])
    expect(zones[1].photos).toHaveLength(1)
  })

  it("뺀 사진만 없어지고 다른 구역은 같은 객체다", () => {
    const next = removeFacilityPhoto(zones, "a")
    expect(next[0].photos.map((p) => p.id)).toEqual(["b"])
    expect(next[1]).toBe(zones[1])
    expect(removeFacilityPhoto(zones, "없음")).toEqual(zones)
  })
})

describe("focusAfterRemove", () => {
  it("다음 사진 → 앞 사진 → 그 구역 추가 버튼", () => {
    expect(focusAfterRemove(zones, "a")).toEqual({ kind: "photo", id: "b" })
    expect(focusAfterRemove(zones, "b")).toEqual({ kind: "photo", id: "a" })
    expect(focusAfterRemove(zones, "c")).toEqual({
      kind: "add",
      zone: "clinicRoom",
    })
    expect(focusAfterRemove(zones, "없음")).toBeNull()
  })
})

describe("toFacilityGalleryItems", () => {
  it("구역 순서대로 펼치고 사진이 빈 줄은 뺀다", () => {
    const withMissing = appendFacilityPhoto(
      zones,
      "reception",
      photo("x", null),
    )
    expect(toFacilityGalleryItems(withMissing)).toEqual([
      { mediaId: 1, caption: "a", zone: "reception" },
      { mediaId: 2, caption: "b", zone: "reception" },
      { mediaId: 3, caption: "c", zone: "clinicRoom" },
    ])
  })

  it("사진을 모두 빼면 빈 목록(공개 화면에서 구역이 숨겨진다)", () => {
    const empty = zones.map((z) => ({ ...z, photos: [] }))
    expect(toFacilityGalleryItems(empty)).toEqual([])
  })
})

describe("checkFacilityPhotoInput", () => {
  const jpg = { type: "image/jpeg" }

  it("다 채우면 오류 없음", () => {
    expect(checkFacilityPhotoInput({ file: jpg, caption: "대기실" })).toEqual(
      {},
    )
  })

  it("사진 없음·gif·공백뿐인 캡션을 각각 막는다", () => {
    expect(checkFacilityPhotoInput({ file: null, caption: "  " })).toEqual({
      file: "사진을 골라 주세요.",
      caption: "캡션을 입력해 주세요.",
    })
    expect(
      checkFacilityPhotoInput({ file: { type: "image/gif" }, caption: "b" }),
    ).toEqual({
      file: "JPG·PNG·WebP 사진만 올릴 수 있습니다.",
    })
  })
})

describe("placeBeside", () => {
  const bounds = { left: 100, right: 1000 }

  it("오른쪽에 자리가 있으면 오른쪽에 둔다", () => {
    expect(placeBeside({ left: 100, right: 280 }, bounds, 288, 12)).toEqual({
      side: "right",
    })
  })

  it("오른쪽이 좁으면 왼쪽에 둔다", () => {
    expect(placeBeside({ left: 820, right: 1000 }, bounds, 288, 12)).toEqual({
      side: "left",
    })
  })

  it("양쪽 다 좁으면 타일 아래에 구역 폭으로 둔다", () => {
    expect(
      placeBeside(
        { left: 250, right: 386 },
        { left: 100, right: 386 },
        288,
        12,
      ),
    ).toEqual({ side: "below", left: -150, width: 286 })
  })

  it("딱 맞으면 옆에 둔다", () => {
    expect(placeBeside({ left: 100, right: 700 }, bounds, 288, 12)).toEqual({
      side: "right",
    })
  })
})
