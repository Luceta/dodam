// 배포한 곳(Vercel·Netlify·그 밖)과 그 배포가 검색에 나와도 되는지. 플랫폼이 넣는 환경변수로만 정한다.
// 요청 헤더(x-vercel-*·x-nf-*)로 플랫폼을 짐작하지 않는다. 요청자가 그 헤더를 꾸며 보낼 수 있다.
// next.config.ts(빌드)와 서버 코드가 함께 쓰므로 Next·server-only 를 import 하지 않는 순수 함수로 둔다(단위 테스트로 확인).
//
// - Vercel: VERCEL=1, VERCEL_ENV(production|preview|development)를 빌드와 실행 모두에 준다
//   (Vercel 문서 System environment variables). 그래서 실행 중에 읽는다(Netlify 대응 전과 같다).
// - Netlify: NETLIFY=true, CONTEXT(production|deploy-preview|branch-deploy|dev)는 빌드 때만 있다
//   (Netlify 문서 Build > Environment variables "Read-only variables"). 함수 실행 중에는 URL·SITE_NAME·SITE_ID 만 있다
//   (Netlify 문서 Functions > Environment variables). 그래서 next.config.ts 가 빌드 때 두 값을
//   compiler.defineServer 로 서버 코드에 글자 그대로 넣는다(브라우저 코드에는 들어가지 않는다).
//   Netlify 빌드 결과물은 Netlify 에서만 돌므로 빌드 때 값이 곧 실행하는 곳이다.
//   Netlify CI 빌드는 NETLIFY=true 를, CLI 빌드(netlify build·serve, netlify deploy --build)는 대신 NETLIFY_LOCAL=true 를
//   넣는다(@netlify/config lib/env/main.js 의 READONLY_ENV 주석). CLI 로 빌드해 올린 배포도 Netlify 에서 돌므로 둘 다 Netlify 로 본다.

export type DeployPlatform = "vercel" | "netlify" | "other"

export type DeployEnv = {
  VERCEL?: string
  VERCEL_ENV?: string
  NETLIFY?: string
  CONTEXT?: string
}

/** 빌드 때 서버 코드에 넣는 Netlify 값의 이름(next.config.ts compiler.defineServer). 다른 코드의 환경변수와 겹치지 않게 앞에 붙인다 */
export const NETLIFY_BUILD_DEFINE = {
  netlify: "process.env.DODAM_BUILD_NETLIFY",
  context: "process.env.DODAM_BUILD_NETLIFY_CONTEXT",
} as const

/** next.config.ts 가 빌드 환경에서 만든다. Netlify 밖에서 빌드하면 둘 다 빈 문자열이다 */
export function netlifyBuildDefines(
  env: Record<string, string | undefined>,
): Record<string, string> {
  const onNetlify = env.NETLIFY === "true" || env.NETLIFY_LOCAL === "true"
  return {
    [NETLIFY_BUILD_DEFINE.netlify]: onNetlify ? "true" : "",
    [NETLIFY_BUILD_DEFINE.context]: onNetlify ? (env.CONTEXT ?? "") : "",
  }
}

/**
 * 서버 실행 중의 값. Vercel 값은 실행 환경에서, Netlify 값은 빌드 때 넣은 글자에서 읽는다.
 * process.env.DODAM_BUILD_* 는 Next 가 컴파일할 때 바꿔 넣으므로 구조 분해·동적 이름으로 읽지 않는다
 */
export function currentDeployEnv(): DeployEnv {
  return {
    VERCEL: process.env.VERCEL,
    VERCEL_ENV: process.env.VERCEL_ENV,
    NETLIFY: process.env.DODAM_BUILD_NETLIFY,
    CONTEXT: process.env.DODAM_BUILD_NETLIFY_CONTEXT,
  }
}

/** Vercel 을 먼저 본다. 두 값이 함께 있을 일은 없지만, 있더라도 Vercel 헤더를 Netlify 로 착각하지 않는다 */
export function deployPlatform(env: DeployEnv): DeployPlatform {
  if (env.VERCEL === "1") return "vercel"
  if (env.NETLIFY === "true") return "netlify"
  return "other"
}

// Netlify 배포 종류 가운데 production 이 아닌 것. 이름은 Netlify 문서의 CONTEXT 값 그대로다
const NETLIFY_PREVIEW_CONTEXTS = new Set([
  "deploy-preview",
  "branch-deploy",
  "dev",
])

/**
 * 미리보기·개발 배포면 true. 주소와 관계없이 검색에서 뺀다.
 * 플랫폼 밖(로컬 next build·start 등)은 false(허용)로 본다. 운영을 잘못 막으면 검색에서 사라지므로
 * 모르는 값은 미리보기로 치지 않는다
 */
export function isPreviewDeployment(env: DeployEnv): boolean {
  switch (deployPlatform(env)) {
    case "vercel":
      return env.VERCEL_ENV === "preview" || env.VERCEL_ENV === "development"
    case "netlify":
      return NETLIFY_PREVIEW_CONTEXTS.has(env.CONTEXT ?? "")
    default:
      return false
  }
}

/**
 * 플랫폼이 실행 중에 알려 주는 운영 주소(끝에 / 없음). 요청 Host 를 읽을 수 없을 때만 쓴다(site.ts).
 * 다른 플랫폼의 같은 이름 변수는 보지 않는다(URL 같은 흔한 이름을 Vercel·로컬에서 잘못 읽지 않게).
 * - Vercel: VERCEL_PROJECT_PRODUCTION_URL(프로토콜 없는 도메인, Vercel 문서 System environment variables)
 * - Netlify: URL(사이트 대표 주소, 프로토콜 포함. 함수 실행 중에도 있는 읽기 전용 변수, Netlify 문서 Functions > Environment variables)
 */
export function platformProductionUrl(
  platform: DeployPlatform,
  env: { VERCEL_PROJECT_PRODUCTION_URL?: string; URL?: string },
): string | undefined {
  const value =
    platform === "vercel"
      ? env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
      : platform === "netlify"
        ? env.URL?.trim()
        : undefined
  if (!value) return undefined
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`
  return url.replace(/\/+$/, "")
}

/**
 * 플랫폼 기본 주소(*.vercel.app, *.netlify.app). 배포 미리보기(deploy-preview-1--이름.netlify.app)도 여기에 든다.
 * 병원 도메인만 검색에 나오게 이 주소는 검색에서 뺀다(사용자 결정). 어느 플랫폼에서 돌든 두 주소를 모두 막는다
 */
export function isPlatformDefaultHost(host: string): boolean {
  return /(^|\.)(vercel|netlify)\.app(:\d+)?$/i.test(host)
}

/** next.config.ts headers() 의 host 조건. Next 가 ^…$ 로 감싸 호스트 이름(포트 제외)에 맞춘다 */
export const PLATFORM_DEFAULT_HOST_PATTERN =
  "(?<sub>.*)\\.(vercel|netlify)\\.app"
