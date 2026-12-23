// 내부시설 목록 편집 순수 함수(facility-gallery-edit.ts)
import { describe, expect, it } from "vitest"

import type { AdminFacilityZone } from "./content-types"
import {
  addFacilityZone,
  appendFacilityPhoto,
  checkFacilityZones,
  facilityPhotoAlt,
  focusAfterRemove,
  focusAfterZoneRemove,
  markFacilityZonesSaved,
  placeBelowRight,
  removeFacilityPhoto,
  removeFacilityZone,
  renameFacilityZone,
  setFacilityPhotoCaption,
  toFacilityGalleryZones,
} from "./facility-gallery-edit"

const photo = (id: string, mediaId: number | null, caption = id) => ({
  id,
  mediaId,
  photo: { src: `/api/media/file/${id}.jpg`, alt: caption },
  caption,
})

const zones: AdminFacilityZone[] = [
  {
    id: "z1",
    name: "접수·대기실",
    isNew: false,
    photos: [photo("a", 1), photo("b", 2)],
  },
  { id: "z2", name: "진료실", isNew: false, photos: [photo("c", 3)] },
  { id: "z3", name: "검사실", isNew: false, photos: [] },
]

describe("appendFacilityPhoto / removeFacilityPhoto", () => {
  it("고른 시설 끝에만 붙이고 원래 배열은 그대로 둔다", () => {
    const next = appendFacilityPhoto(zones, "z2", photo("n", 9))
    expect(next[1].photos.map((p) => p.id)).toEqual(["c", "n"])
    expect(next[0]).toBe(zones[0])
    expect(zones[1].photos).toHaveLength(1)
  })

  it("뺀 사진만 없어지고 다른 시설은 같은 객체다", () => {
    const next = removeFacilityPhoto(zones, "a")
    expect(next[0].photos.map((p) => p.id)).toEqual(["b"])
    expect(next[1]).toBe(zones[1])
    expect(removeFacilityPhoto(zones, "없음")).toEqual(zones)
  })
})

describe("focusAfterRemove", () => {
  it("다음 사진 → 앞 사진 → 그 시설 추가 버튼", () => {
    expect(focusAfterRemove(zones, "a")).toEqual({ kind: "photo", id: "b" })
    expect(focusAfterRemove(zones, "b")).toEqual({ kind: "photo", id: "a" })
    expect(focusAfterRemove(zones, "c")).toEqual({ kind: "add", zoneId: "z2" })
    expect(focusAfterRemove(zones, "없음")).toBeNull()
  })
})

describe("시설 추가·삭제·이름 고치기", () => {
  it("새 시설은 이름이 빈 채로 맨 뒤에 붙고 새 시설로 표시된다", () => {
    const next = addFacilityZone(zones, "new-zone-1")
    expect(next.map((z) => z.id)).toEqual(["z1", "z2", "z3", "new-zone-1"])
    expect(next[3]).toEqual({
      id: "new-zone-1",
      name: "",
      isNew: true,
      photos: [],
    })
    expect(zones).toHaveLength(3)
  })

  it("시설을 빼면 그 사진도 함께 빠지고 나머지 순서는 그대로다", () => {
    expect(removeFacilityZone(zones, "z1").map((z) => z.id)).toEqual([
      "z2",
      "z3",
    ])
  })

  it("이름은 입력값 그대로 바꾸고 다른 시설은 같은 객체다", () => {
    const next = renameFacilityZone(zones, "z2", " 진료실 1 ")
    expect(next[1].name).toBe(" 진료실 1 ")
    expect(next[0]).toBe(zones[0])
  })

  it("시설을 뺀 뒤 포커스: 다음 시설 × → 앞 시설 × → + 시설 추가", () => {
    expect(focusAfterZoneRemove(zones, "z1")).toEqual({
      kind: "zone",
      id: "z2",
    })
    expect(focusAfterZoneRemove(zones, "z3")).toEqual({
      kind: "zone",
      id: "z2",
    })
    expect(focusAfterZoneRemove([zones[0]], "z1")).toEqual({
      kind: "addZone",
    })
  })

  it("이름 오류를 시설 id 로 모은다(빈 이름·중복)", () => {
    const next = renameFacilityZone(
      addFacilityZone(addFacilityZone(zones, "n1"), "n2"),
      "n2",
      " 진료실",
    )
    expect([...checkFacilityZones(next)]).toEqual([
      ["n1", "시설 이름을 입력해 주세요."],
      ["n2", "같은 이름의 시설이 이미 있습니다."],
    ])
    expect(checkFacilityZones(zones).size).toBe(0)
  })

  it("저장에 성공하면 이름을 다듬고 새 시설도 저장된 시설로 본다", () => {
    const next = markFacilityZonesSaved(
      renameFacilityZone(addFacilityZone(zones, "n1"), "n1", " 놀이실 "),
    )
    expect(next[3]).toMatchObject({ name: "놀이실", isNew: false })
    expect(next.every((z) => !z.isNew)).toBe(true)
  })
})

describe("toFacilityGalleryZones", () => {
  it("시설 순서·사진 순서대로 보내고 사진이 빈 줄은 뺀다", () => {
    const withMissing = appendFacilityPhoto(zones, "z1", photo("x", null))
    expect(toFacilityGalleryZones(withMissing)).toEqual([
      {
        name: "접수·대기실",
        photos: [
          { mediaId: 1, caption: "a" },
          { mediaId: 2, caption: "b" },
        ],
      },
      { name: "진료실", photos: [{ mediaId: 3, caption: "c" }] },
      { name: "검사실", photos: [] },
    ])
  })

  it("추가·삭제·이름 변경 뒤에도 남은 시설의 사진은 그대로 간다", () => {
    let next = removeFacilityZone(zones, "z3")
    next = renameFacilityZone(next, "z2", "진료실 1")
    next = addFacilityZone(next, "new-zone-1")
    next = renameFacilityZone(next, "new-zone-1", "놀이치료실")
    next = appendFacilityPhoto(next, "new-zone-1", photo("n", 9, "놀이방"))
    expect(toFacilityGalleryZones(next)).toEqual([
      {
        name: "접수·대기실",
        photos: [
          { mediaId: 1, caption: "a" },
          { mediaId: 2, caption: "b" },
        ],
      },
      { name: "진료실 1", photos: [{ mediaId: 3, caption: "c" }] },
      { name: "놀이치료실", photos: [{ mediaId: 9, caption: "놀이방" }] },
    ])
  })

  it("시설을 모두 빼면 빈 목록(공개 화면에 갤러리가 그려지지 않는다)", () => {
    expect(toFacilityGalleryZones([])).toEqual([])
  })
})

describe("setFacilityPhotoCaption", () => {
  it("고른 사진의 캡션만 입력값 그대로 바꾸고 원래 배열은 그대로 둔다", () => {
    const next = setFacilityPhotoCaption(zones, "b", " 복도 ")
    expect(next[0]?.photos.map(({ caption }) => caption)).toEqual([
      "a",
      " 복도 ",
    ])
    expect(next[1]).toBe(zones[1])
    expect(zones[0]?.photos[1]?.caption).toBe("b")
  })

  it("저장한 뒤에는 캡션도 다듬은 값으로 맞춘다", () => {
    const next = markFacilityZonesSaved(
      setFacilityPhotoCaption(zones, "b", " 복도 "),
    )
    expect(next[0]?.photos[1]?.caption).toBe("복도")
  })

  it("캡션을 비우면 빈 캡션으로 저장 입력에 들어간다", () => {
    const next = setFacilityPhotoCaption(zones, "c", "")
    expect(toFacilityGalleryZones(next)[1]?.photos).toEqual([
      { mediaId: 3, caption: "" },
    ])
  })
})

describe("facilityPhotoAlt", () => {
  it("시설 이름으로 설명 글을 만들고, 이름이 비면 내부시설 사진", () => {
    expect(facilityPhotoAlt(" 진료실 ")).toBe("진료실 사진")
    expect(facilityPhotoAlt("  ")).toBe("내부시설 사진")
  })
})

describe("placeBelowRight", () => {
  const bounds = { left: 0, right: 1000 }

  it("창 오른쪽 끝을 버튼 오른쪽 끝에 맞춘다", () => {
    expect(placeBelowRight({ left: 500, right: 544 }, bounds, 288)).toEqual({
      left: 544 - 288 - 500,
      width: 288,
    })
  })

  it("구역 왼쪽을 넘으면 넘는 만큼만 오른쪽으로 민다", () => {
    expect(placeBelowRight({ left: 100, right: 144 }, bounds, 288)).toEqual({
      left: -100,
      width: 288,
    })
  })

  it("구역이 창보다 좁으면 구역 폭 전체로 둔다", () => {
    expect(
      placeBelowRight({ left: 200, right: 244 }, { left: 16, right: 280 }, 288),
    ).toEqual({ left: -184, width: 264 })
  })
})
