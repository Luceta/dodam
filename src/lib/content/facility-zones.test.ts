// 내부시설 공개 화면의 시설(탭) 도우미(facility-zones.ts)
import { describe, expect, it } from "vitest"

import {
  facilityCaption,
  facilityThumbnailLabel,
  facilityViewerLine,
  facilityViewerTitle,
  firstFacilityPhoto,
  visibleFacilityZones,
} from "./facility-zones"
import type { FacilityZone } from "./types"

const photo = (file: string) => ({
  photo: { src: `/images/facilities/${file}`, alt: `${file} 사진` },
  caption: file,
})

describe("visibleFacilityZones", () => {
  it("관리자가 정한 순서 그대로, 사진 0장 시설만 뺀다", () => {
    const zones: FacilityZone[] = [
      { name: "상담실", photos: [photo("9.jpg")] },
      { name: "검사실", photos: [] },
      { name: "놀이치료실", photos: [photo("n.jpg"), photo("m.jpg")] },
      { name: "진료실", photos: [photo("5.jpg")] },
    ]
    expect(visibleFacilityZones(zones).map(({ name }) => name)).toEqual([
      "상담실",
      "놀이치료실",
      "진료실",
    ])
  })

  it("시설이 없거나 모두 0장이면 빈 목록", () => {
    expect(visibleFacilityZones([])).toEqual([])
    expect(visibleFacilityZones([{ name: "진료실", photos: [] }])).toEqual([])
  })
})

describe("firstFacilityPhoto", () => {
  it("사진이 있는 첫 시설의 첫 사진", () => {
    expect(
      firstFacilityPhoto([
        { name: "접수·대기실", photos: [] },
        { name: "진료실", photos: [photo("5.jpg"), photo("6.jpg")] },
      ]),
    ).toEqual(photo("5.jpg").photo)
    expect(firstFacilityPhoto([])).toBeUndefined()
  })
})

describe("캡션 표시 규칙(캡션은 비워도 된다)", () => {
  it("캡션이 있으면 다듬어 보여 주고, 비었거나 공백뿐이면 그리지 않는다", () => {
    expect(facilityCaption(" 놀이치료실 입구 ")).toBe("놀이치료실 입구")
    expect(facilityCaption("")).toBeUndefined()
    expect(facilityCaption("   ")).toBeUndefined()
  })

  it("크게 보기 아래 줄: 캡션이 없으면 구분점 없이 장수만", () => {
    expect(facilityViewerLine("대기실", 1, 5)).toBe("대기실 · 2 / 5")
    expect(facilityViewerLine("", 0, 3)).toBe("1 / 3")
    expect(facilityViewerLine("  ", 2, 3)).toBe("3 / 3")
  })

  it("크게 보기 제목: 캡션이 없으면 콜론 없이 시설 이름만", () => {
    expect(facilityViewerTitle("진료실", "진료 책상")).toBe(
      "진료실 사진 크게 보기: 진료 책상",
    )
    expect(facilityViewerTitle("진료실", "")).toBe("진료실 사진 크게 보기")
  })

  it("썸네일 이름: 캡션이 없으면 시설 이름으로 대신한다", () => {
    expect(facilityThumbnailLabel("진료실", "진료 책상", 0)).toBe(
      "사진 1: 진료 책상",
    )
    expect(facilityThumbnailLabel("진료실", " ", 1)).toBe("사진 2: 진료실")
  })
})
