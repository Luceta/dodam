import { describe, expect, it } from "vitest"

import { securityHeaders } from "./security-headers"

const valueOf = (
  key: string,
  options: Parameters<typeof securityHeaders>[0] = { isDev: false },
) => securityHeaders(options).find((header) => header.key === key)?.value ?? ""

const CSP = "Content-Security-Policy"

describe("securityHeaders", () => {
  it("다른 사이트가 화면을 끼워 넣거나 폼을 밖으로 보내지 못하게 바로 막는다", () => {
    const csp = valueOf(CSP)
    expect(csp).toContain("frame-ancestors 'self'")
    expect(csp).toContain("form-action 'self'")
    expect(csp).toContain("object-src 'none'")
    expect(valueOf("X-Frame-Options")).toBe("SAMEORIGIN")
    expect(valueOf("X-Content-Type-Options")).toBe("nosniff")
  })

  it("허용 목록 밖의 스크립트·사진·통신을 기록만 하지 않고 차단한다", () => {
    const csp = valueOf(CSP)
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain("script-src 'self'")
    expect(csp).toContain("img-src 'self'")
    expect(csp).toContain("connect-src 'self'")
    expect(valueOf(`${CSP}-Report-Only`)).toBe("")
  })

  it("eval 과 http 주소는 개발 서버에서만 허용한다", () => {
    expect(valueOf(CSP)).not.toContain("'unsafe-eval'")
    expect(valueOf(CSP)).not.toContain("http://")
    expect(valueOf(CSP, { isDev: true })).toContain("'unsafe-eval'")
  })

  it("사진 저장소는 경로를 뺀 출처만 넣고, 비었거나 틀린 값은 넣지 않는다", () => {
    const value = valueOf(CSP, {
      isDev: false,
      mediaPublicUrl: "https://ref.supabase.co/storage/v1/object/public/media",
      mediaUploadUrl: "https://ref.storage.supabase.co/storage/v1/s3",
    })
    expect(value).toMatch(/img-src [^;]*https:\/\/ref\.supabase\.co(;| |$)/)
    expect(value).toMatch(
      /connect-src [^;]*https:\/\/ref\.storage\.supabase\.co(;| |$)/,
    )
    expect(value).not.toContain("/storage/v1")
    const empty = valueOf(CSP, {
      isDev: false,
      mediaPublicUrl: " ",
      mediaUploadUrl: "주소 아님",
    })
    expect(empty).toBe(valueOf(CSP))
  })
})
