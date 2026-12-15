// 2차 콘텐츠 관리 화면 역할(content-roles.ts, PRD 16장 잠정값)과 컬렉션·Global 접근 규칙이 같은지 본다.
import type { PayloadRequest } from "payload"
import { describe, expect, it, vi } from "vitest"

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))

import { Banners } from "@/collections/Banners"
import { Faqs } from "@/collections/Faqs"
import { StaffMembers } from "@/collections/StaffMembers"
import { ClinicHours } from "@/globals/ClinicHours"
import { FacilityGallery } from "@/globals/FacilityGallery"
import { HomeHero } from "@/globals/HomeHero"
import { TreatmentPrograms } from "@/globals/TreatmentPrograms"

import {
  canUseContentScreen,
  contentScreenRoles,
  type ContentScreen,
} from "./content-roles"

type User = PayloadRequest["user"]

const userOf = (role: string, isActive = true) =>
  ({ id: 1, collection: "users", role, isActive }) as unknown as User

const screens = Object.keys(contentScreenRoles) as ContentScreen[]

describe("canUseContentScreen", () => {
  it("직원은 어느 화면도 못 쓰고, 원장·관리자는 모든 화면", () => {
    expect(
      screens.filter((s) => canUseContentScreen(userOf("staff"), s)),
    ).toEqual([])
    for (const role of ["director", "manager"]) {
      expect(screens.every((s) => canUseContentScreen(userOf(role), s))).toBe(
        true,
      )
    }
  })

  it("비로그인·비활성 계정·모르는 역할은 어느 화면도 못 쓴다", () => {
    for (const screen of screens) {
      expect(canUseContentScreen(null, screen)).toBe(false)
      expect(canUseContentScreen(userOf("director", false), screen)).toBe(false)
      expect(canUseContentScreen(userOf("developer"), screen)).toBe(false)
    }
  })
})

describe("컬렉션·Global 접근 규칙과 같다", () => {
  const writeAccess = {
    home: HomeHero.access?.update,
    banners: Banners.access?.update,
    hours: ClinicHours.access?.update,
    facilities: FacilityGallery.access?.update,
    doctors: StaffMembers.access?.update,
    counselors: StaffMembers.access?.update,
    programs: TreatmentPrograms.access?.update,
    faq: Faqs.access?.update,
  } satisfies Record<ContentScreen, unknown>

  for (const screen of screens) {
    it(`${screen}`, async () => {
      const access = writeAccess[screen]
      expect(access).toBeTypeOf("function")
      for (const role of ["director", "manager", "staff"]) {
        for (const isActive of [true, false]) {
          const user = userOf(role, isActive)
          const allowed = await (
            access as (args: { req: { user: User } }) => unknown
          )({ req: { user } })
          expect(Boolean(allowed), `${role} ${isActive}`).toBe(
            canUseContentScreen(user, screen),
          )
        }
      }
    })
  }
})
