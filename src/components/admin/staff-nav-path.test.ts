import { describe, expect, it } from "vitest"

import { navCurrent } from "./staff-nav-path"

describe("navCurrent", () => {
  it("초진접수는 첫 화면에서 page, 접수 글 상세에서 true 다", () => {
    expect(navCurrent("/admin", "/admin")).toBe("page")
    expect(navCurrent("/admin", "/admin/")).toBe("page")
    expect(navCurrent("/admin", "/admin/intake/abc123")).toBe("true")
  })

  it("초진접수는 다른 메뉴 화면에서 꺼진다", () => {
    expect(navCurrent("/admin", "/admin/facilities")).toBeUndefined()
    expect(navCurrent("/admin", "/admin/staff")).toBeUndefined()
    expect(navCurrent("/admin", "/admin/account")).toBeUndefined()
  })

  it("그 밖의 메뉴는 자기 주소에서 page, 그 아래에서 true 다", () => {
    expect(navCurrent("/admin/faq", "/admin/faq")).toBe("page")
    expect(navCurrent("/admin/doctors", "/admin/doctors/")).toBe("page")
    expect(navCurrent("/admin/staff", "/admin/staff/1")).toBe("true")
  })

  it("이름이 비슷한 다른 주소에서는 켜지지 않는다", () => {
    expect(navCurrent("/admin/faq", "/admin/faqs")).toBeUndefined()
    expect(navCurrent("/admin/doctors", "/admin")).toBeUndefined()
  })
})
