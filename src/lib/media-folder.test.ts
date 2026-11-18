import { describe, expect, it } from "vitest"

import type { FacilityZone } from "./content/types"
import { facilityFolder, mediaFolders, staffFolder } from "./media-folder"

describe("사진 저장 폴더", () => {
  it("내부시설은 facilities 아래 구역 폴더", () => {
    const zones: FacilityZone[] = [
      "reception",
      "clinicRoom",
      "testingRoom",
      "therapyRoom",
      "counselingRoom",
    ]
    expect(zones.map(facilityFolder)).toEqual([
      "facilities/reception",
      "facilities/clinic-room",
      "facilities/testing-room",
      "facilities/therapy-room",
      "facilities/counseling-room",
    ])
  })

  it("의료진·상담진은 각자 폴더", () => {
    expect(staffFolder("doctor")).toBe("doctors")
    expect(staffFolder("counselor")).toBe("counselors")
  })

  it("폴더 이름은 Supabase 가 받는 영문 소문자·숫자·-·/ 만 쓴다", () => {
    const all = [
      ...Object.values(mediaFolders),
      facilityFolder("clinicRoom"),
      staffFolder("doctor"),
    ]
    for (const folder of all)
      expect(folder).toMatch(/^[a-z0-9-]+(\/[a-z0-9-]+)*$/)
  })
})
