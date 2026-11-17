import { describe, expect, it } from "vitest"

import {
  deployPlatform,
  isPlatformDefaultHost,
  isPreviewDeployment,
  netlifyBuildDefines,
  PLATFORM_DEFAULT_HOST_PATTERN,
  platformProductionUrl,
} from "./deploy-platform"

describe("deployPlatform", () => {
  it("VERCEL=1 이면 vercel", () => {
    expect(deployPlatform({ VERCEL: "1" })).toBe("vercel")
  })

  it("Netlify 빌드 값이 true 면 netlify", () => {
    expect(deployPlatform({ NETLIFY: "true", CONTEXT: "production" })).toBe(
      "netlify",
    )
  })

  it("둘 다 있으면 Vercel 을 먼저 본다(Vercel 에서 Netlify 헤더를 믿지 않게)", () => {
    expect(deployPlatform({ VERCEL: "1", NETLIFY: "true" })).toBe("vercel")
  })

  it("값이 없거나 다른 글자면 other(로컬 next start 등)", () => {
    expect(deployPlatform({})).toBe("other")
    expect(deployPlatform({ VERCEL: "", NETLIFY: "" })).toBe("other")
    expect(deployPlatform({ VERCEL: "true", NETLIFY: "1" })).toBe("other")
  })
})

describe("isPreviewDeployment", () => {
  it("Vercel 미리보기·개발 배포는 true, 운영은 false", () => {
    expect(isPreviewDeployment({ VERCEL: "1", VERCEL_ENV: "preview" })).toBe(
      true,
    )
    expect(
      isPreviewDeployment({ VERCEL: "1", VERCEL_ENV: "development" }),
    ).toBe(true)
    expect(isPreviewDeployment({ VERCEL: "1", VERCEL_ENV: "production" })).toBe(
      false,
    )
  })

  it("Netlify 배포 미리보기·브랜치 배포·dev 는 true, production 은 false", () => {
    for (const context of ["deploy-preview", "branch-deploy", "dev"]) {
      expect(isPreviewDeployment({ NETLIFY: "true", CONTEXT: context })).toBe(
        true,
      )
    }
    expect(
      isPreviewDeployment({ NETLIFY: "true", CONTEXT: "production" }),
    ).toBe(false)
  })

  it("플랫폼 밖·모르는 값은 막지 않는다(운영을 잘못 막지 않게)", () => {
    expect(isPreviewDeployment({})).toBe(false)
    expect(isPreviewDeployment({ NETLIFY: "true", CONTEXT: "" })).toBe(false)
    // 플랫폼이 아니면 같은 이름의 다른 값을 보지 않는다
    expect(isPreviewDeployment({ VERCEL_ENV: "preview" })).toBe(false)
    expect(isPreviewDeployment({ CONTEXT: "deploy-preview" })).toBe(false)
  })
})

describe("netlifyBuildDefines", () => {
  it("Netlify 빌드면 NETLIFY 와 CONTEXT 를 그대로 넣는다", () => {
    expect(
      netlifyBuildDefines({ NETLIFY: "true", CONTEXT: "deploy-preview" }),
    ).toEqual({
      "process.env.DODAM_BUILD_NETLIFY": "true",
      "process.env.DODAM_BUILD_NETLIFY_CONTEXT": "deploy-preview",
    })
  })

  it("Netlify CLI 빌드(NETLIFY_LOCAL=true)도 Netlify 로 넣는다", () => {
    expect(
      netlifyBuildDefines({ NETLIFY_LOCAL: "true", CONTEXT: "production" }),
    ).toEqual({
      "process.env.DODAM_BUILD_NETLIFY": "true",
      "process.env.DODAM_BUILD_NETLIFY_CONTEXT": "production",
    })
  })

  it("Netlify 밖 빌드면 둘 다 빈 문자열(CONTEXT 가 따로 있어도 넣지 않는다)", () => {
    expect(netlifyBuildDefines({ VERCEL: "1", CONTEXT: "production" })).toEqual(
      {
        "process.env.DODAM_BUILD_NETLIFY": "",
        "process.env.DODAM_BUILD_NETLIFY_CONTEXT": "",
      },
    )
  })
})

describe("platformProductionUrl", () => {
  const env = {
    VERCEL_PROJECT_PRODUCTION_URL: "dodam-nine.vercel.app",
    URL: "https://www.dodam-clinic.kr/",
  }

  it("Vercel 은 VERCEL_PROJECT_PRODUCTION_URL 에 https 를 붙인다", () => {
    expect(platformProductionUrl("vercel", env)).toBe(
      "https://dodam-nine.vercel.app",
    )
  })

  it("Netlify 는 URL(프로토콜 포함)을 끝의 / 만 지워 쓴다", () => {
    expect(platformProductionUrl("netlify", env)).toBe(
      "https://www.dodam-clinic.kr",
    )
  })

  it("다른 플랫폼의 변수·흔한 이름 URL 은 보지 않는다", () => {
    expect(platformProductionUrl("other", env)).toBeUndefined()
    expect(
      platformProductionUrl("vercel", { URL: "https://x.example" }),
    ).toBeUndefined()
    expect(
      platformProductionUrl("netlify", {
        VERCEL_PROJECT_PRODUCTION_URL: "dodam-nine.vercel.app",
      }),
    ).toBeUndefined()
    expect(platformProductionUrl("netlify", { URL: "  " })).toBeUndefined()
  })
})

describe("isPlatformDefaultHost", () => {
  it("vercel.app·netlify.app 주소(배포 미리보기 포함)", () => {
    for (const host of [
      "dodam-nine.vercel.app",
      "dodam-git-dev-team.vercel.app",
      "dodam.netlify.app",
      "deploy-preview-12--dodam.netlify.app",
      "6915a0c3b1--dodam.netlify.app",
      "dodam.netlify.app:443",
      "DODAM.NETLIFY.APP",
    ]) {
      expect(isPlatformDefaultHost(host)).toBe(true)
    }
  })

  it("병원 도메인·비슷한 이름은 아니다", () => {
    for (const host of [
      "www.dodam-clinic.kr",
      "localhost:3108",
      "netlify.app.example.com",
      "myvercel.app.kr",
      "",
    ]) {
      expect(isPlatformDefaultHost(host)).toBe(false)
    }
  })

  it("next.config.ts 의 host 조건도 같은 주소에 맞는다(Next 는 ^…$ 로 감싼다)", () => {
    const pattern = new RegExp(`^${PLATFORM_DEFAULT_HOST_PATTERN}$`)
    expect(pattern.test("dodam-nine.vercel.app")).toBe(true)
    expect(pattern.test("deploy-preview-12--dodam.netlify.app")).toBe(true)
    expect(pattern.test("www.dodam-clinic.kr")).toBe(false)
    expect(pattern.test("netlify.app.example.com")).toBe(false)
  })
})
