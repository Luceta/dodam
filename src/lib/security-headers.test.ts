import { describe, expect, it } from "vitest"

import { securityHeaders } from "./security-headers"

const valueOf = (
  key: string,
  options: Parameters<typeof securityHeaders>[0] = { isDev: false },
) => securityHeaders(options).find((header) => header.key === key)?.value ?? ""

const REPORT_ONLY = "Content-Security-Policy-Report-Only"

describe("securityHeaders", () => {
  it("다른 사이트가 화면을 끼워 넣거나 폼을 밖으로 보내지 못하게 바로 막는다", () => {
    const csp = valueOf("Content-Security-Policy")
    expect(csp).toContain("frame-ancestors 'self'")
    expect(csp).toContain("form-action 'self'")
    expect(csp).toContain("object-src 'none'")
    expect(valueOf("X-Frame-Options")).toBe("SAMEORIGIN")
    expect(valueOf("X-Content-Type-Options")).toBe("nosniff")
  })

  it("스크립트 허용 목록은 아직 차단하지 않고 기록만 한다", () => {
    expect(valueOf("Content-Security-Policy")).not.toContain("script-src")
    expect(valueOf(REPORT_ONLY)).toContain("script-src 'self'")
  })

  it("eval 과 http 주소는 개발 서버에서만 허용한다", () => {
    expect(valueOf(REPORT_ONLY)).not.toContain("'unsafe-eval'")
    expect(valueOf(REPORT_ONLY)).not.toContain("http://")
    expect(valueOf(REPORT_ONLY, { isDev: true })).toContain("'unsafe-eval'")
  })

  it("사진 저장소는 경로를 뺀 출처만 넣고, 비었거나 틀린 값은 넣지 않는다", () => {
    const value = valueOf(REPORT_ONLY, {
      isDev: false,
      mediaPublicUrl: "https://ref.supabase.co/storage/v1/object/public/media",
      mediaUploadUrl: "https://ref.storage.supabase.co/storage/v1/s3",
    })
    expect(value).toMatch(/img-src [^;]*https:\/\/ref\.supabase\.co(;| |$)/)
    expect(value).toMatch(
      /connect-src [^;]*https:\/\/ref\.storage\.supabase\.co(;| |$)/,
    )
    expect(value).not.toContain("/storage/v1")
    const empty = valueOf(REPORT_ONLY, {
      isDev: false,
      mediaPublicUrl: " ",
      mediaUploadUrl: "주소 아님",
    })
    expect(empty).toBe(valueOf(REPORT_ONLY))
  })
})
