import "server-only"

import { headers } from "next/headers"

import {
  currentDeployEnv,
  deployPlatform,
  type DeployPlatform,
} from "../deploy-platform"

// 접속 IP(PRD 13-1 시도 제한·제출 제한 키). 키에는 HMAC 으로만 쓰고 원문은 저장하지 않는다.
// 어느 헤더를 믿을지는 요청 헤더가 아니라 배포 플랫폼(환경변수, deploy-platform.ts)으로 정한다.
// 플랫폼을 헤더로 짐작하면 요청자가 다른 플랫폼의 헤더를 꾸며 보내 IP 를 바꿀 수 있다.
// - Netlify: Netlify 가 넣는 x-nf-client-connection-ip 만 믿는다. Netlify 가 접속 IP 용으로 지원한다고 밝힌 헤더다
//   (Netlify 포럼 공지 "Upcoming change: stripping exposed Netlify headers", 2022). x-real-ip·x-vercel-*·x-forwarded-for 는
//   Netlify 가 덮어쓰는지 확인되지 않아 보지 않는다.
// - 그 밖(Vercel 포함): Netlify 대응 전과 같다. production 은 Vercel 이 직접 넣는 x-real-ip / x-vercel-forwarded-for 만 믿는다.
//   Vercel 은 요청자가 보낸 X-Forwarded-For 를 덮어쓰지만(문서 Request headers), 다른 앞단에서도 위조되지 않도록
//   요청자가 정할 수 있는 x-forwarded-for 는 개발에서만 쓴다. Vercel 의 시스템 환경변수 노출이 꺼져 VERCEL 이 없어도
//   Vercel 헤더를 읽도록 "vercel" 과 "other" 를 같게 둔다. x-nf-* 는 Netlify 에서만 본다.
// 값이 없으면 "unknown" 한 묶음이 되고, 이때도 글 단위 한도(policy.ts POST_MAX_FAILURES)가 대입을 막는다.
// Cloudflare 를 프록시로 앞에 두면 이 값이 Cloudflare IP 가 된다(docs/environment.md).

type HeaderReader = Pick<Headers, "get">

const firstOf = (value: string | null) => value?.split(",")[0]

/** 플랫폼별로 믿는 헤더에서 IP 를 고른다. 단위 테스트용으로 헤더·플랫폼·NODE_ENV 를 받는다 */
export function pickClientIp(
  list: HeaderReader,
  platform: DeployPlatform,
  nodeEnv: string | undefined,
): string {
  const developmentOnly =
    nodeEnv === "production" ? undefined : firstOf(list.get("x-forwarded-for"))
  const trusted =
    platform === "netlify"
      ? (list.get("x-nf-client-connection-ip") ?? developmentOnly)
      : (list.get("x-real-ip") ??
        firstOf(list.get("x-vercel-forwarded-for")) ??
        developmentOnly)
  return trusted?.trim() || "unknown"
}

export async function clientIp(): Promise<string> {
  return pickClientIp(
    await headers(),
    deployPlatform(currentDeployEnv()),
    process.env.NODE_ENV,
  )
}
