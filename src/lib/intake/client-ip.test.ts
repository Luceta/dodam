import { describe, expect, it } from "vitest"

import { pickClientIp } from "./client-ip"

// 요청자가 마음대로 넣을 수 있는 헤더를 모두 꾸며 보낸 요청
const spoofed = {
  "x-forwarded-for": "6.6.6.1, 10.0.0.1",
  "x-real-ip": "6.6.6.2",
  "x-vercel-forwarded-for": "6.6.6.3",
}

const request = (values: Record<string, string>) => new Headers(values)

describe("pickClientIp — Netlify", () => {
  it("x-nf-client-connection-ip 만 믿는다(꾸민 Vercel·XFF 헤더는 보지 않는다)", () => {
    const list = request({
      ...spoofed,
      "x-nf-client-connection-ip": "203.0.113.7",
    })
    expect(pickClientIp(list, "netlify", "production")).toBe("203.0.113.7")
  })

  it("Netlify 헤더가 없으면 꾸민 헤더 대신 unknown", () => {
    expect(pickClientIp(request(spoofed), "netlify", "production")).toBe(
      "unknown",
    )
  })

  it("개발(netlify dev)에서만 x-forwarded-for 를 쓴다", () => {
    expect(
      pickClientIp(
        request({ "x-forwarded-for": "127.0.0.1, ::1" }),
        "netlify",
        "development",
      ),
    ).toBe("127.0.0.1")
  })
})

describe("pickClientIp — Vercel·그 밖(Netlify 대응 전과 같다)", () => {
  it("Vercel 에서 꾸민 x-nf-client-connection-ip 는 믿지 않는다", () => {
    const list = request({
      "x-nf-client-connection-ip": "6.6.6.9",
      "x-real-ip": "198.51.100.4",
    })
    expect(pickClientIp(list, "vercel", "production")).toBe("198.51.100.4")
    expect(
      pickClientIp(
        request({ "x-nf-client-connection-ip": "6.6.6.9" }),
        "vercel",
        "production",
      ),
    ).toBe("unknown")
  })

  it("x-real-ip → x-vercel-forwarded-for 첫 값 순서", () => {
    expect(
      pickClientIp(
        request({ "x-vercel-forwarded-for": "198.51.100.5, 10.0.0.2" }),
        "vercel",
        "production",
      ),
    ).toBe("198.51.100.5")
  })

  it("production 에서는 x-forwarded-for 를 쓰지 않는다", () => {
    expect(
      pickClientIp(
        request({ "x-forwarded-for": "6.6.6.1" }),
        "vercel",
        "production",
      ),
    ).toBe("unknown")
    expect(
      pickClientIp(
        request({ "x-forwarded-for": "6.6.6.1" }),
        "other",
        "production",
      ),
    ).toBe("unknown")
  })

  it("Vercel 시스템 변수가 없어도(other) Vercel 헤더를 읽는다", () => {
    expect(
      pickClientIp(
        request({ "x-real-ip": "198.51.100.6" }),
        "other",
        "production",
      ),
    ).toBe("198.51.100.6")
  })

  it("개발에서는 x-forwarded-for 첫 값, 앞뒤 공백은 지운다", () => {
    expect(
      pickClientIp(
        request({ "x-forwarded-for": " 127.0.0.1 , ::1" }),
        "other",
        "development",
      ),
    ).toBe("127.0.0.1")
    expect(pickClientIp(request({}), "other", "development")).toBe("unknown")
  })
})
