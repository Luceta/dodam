import "server-only"

import { headers } from "next/headers"

// 접속 IP(PRD 13-1 시도 제한·제출 제한 키). 키에는 HMAC 으로만 쓰고 원문은 저장하지 않는다.
// production 은 Vercel 이 직접 넣는 x-real-ip / x-vercel-forwarded-for 만 믿는다.
// Vercel 은 요청자가 보낸 X-Forwarded-For 를 덮어쓰지만(문서 Request headers), 다른 앞단에서도 위조되지 않도록
// 요청자가 정할 수 있는 x-forwarded-for 는 개발에서만 쓴다. 값이 없으면 "unknown" 한 묶음이 되고,
// 이때도 글 단위 한도(policy.ts POST_MAX_FAILURES)가 대입을 막는다.
// DNS 는 Vercel 네임서버라 앞단 프록시가 없다. Cloudflare 같은 프록시를 앞에 두면 이 값이 그 프록시 IP 가 된다(docs/environment.md).
export async function clientIp(): Promise<string> {
  const list = await headers()
  const trusted =
    list.get("x-real-ip") ??
    list.get("x-vercel-forwarded-for")?.split(",")[0] ??
    (process.env.NODE_ENV === "production"
      ? undefined
      : list.get("x-forwarded-for")?.split(",")[0])
  return trusted?.trim() || "unknown"
}
