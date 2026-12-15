// 홈·사이트 기본 설명(clinicDescription)이 홈 첫 화면 제목을 따라가는지 본다
import { describe, expect, it } from "vitest"

import { clinicHours } from "@/lib/content/data/clinic-hours"
import { clinicInfo } from "@/lib/content/data/clinic-info"
import { homeHero } from "@/lib/content/data/home-hero"

import { clinicDescription } from "./metadata"

describe("clinicDescription", () => {
  it("홈 첫 화면 제목 줄을 한 문장으로 이어 앞에 두고 주소·대표전화를 붙인다", () => {
    const description = clinicDescription(clinicInfo, clinicHours, {
      ...homeHero,
      titleLines: ["마음을 함께", "돌봅니다"],
    })
    expect(description.startsWith("마음을 함께 돌봅니다. ")).toBe(true)
    expect(description).toContain(clinicInfo.address)
    expect(description).toContain(`대표전화 ${clinicInfo.phone}`)
  })

  it("기본 문구면 지금과 같은 설명이다", () => {
    expect(
      clinicDescription(clinicInfo, clinicHours, homeHero).startsWith(
        "전문의 3인이 함께 진료합니다. ",
      ),
    ).toBe(true)
  })

  it("제목이 마침표·물음표·느낌표로 끝나면 마침표를 더 붙이지 않는다", () => {
    for (const end of [".", "?", "!"]) {
      const description = clinicDescription(clinicInfo, clinicHours, {
        ...homeHero,
        titleLines: [`함께 진료합니다${end}`],
      })
      expect(description.startsWith(`함께 진료합니다${end} `)).toBe(true)
    }
  })
})
