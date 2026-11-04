import "server-only"

import config from "@payload-config"
import { cookies } from "next/headers"
import { getPayload, type Payload } from "payload"

import { isValidPublicId } from "../ids"
import {
  checkIntakePassword,
  type PasswordCheckResult,
  type PasswordCheckStore,
  type RateLimitState,
} from "./password-check"
import { VIEW_TOKEN_MINUTES } from "./policy"
import { signViewToken, verifyViewToken } from "./protect"
import type { PublicId } from "./types"

// 초진 접수 글 비밀번호 확인과 열람 토큰(PRD 13-1). 서버 코드만 부른다.
// 접수 컬렉션은 access 가 전부 false 라, 검사를 이 파일에서 마친 뒤 Local API 를 overrideAccess: true 로 부른다.
// 글 내용 응답은 캐시하지 않는다(부르는 쪽에서 "use cache" 금지).

const VIEW_COOKIE = "dodam_intake_view"

/** Payload Local API 로 만든 저장소. 시도 제한 행은 키 하나에 한 행이다 */
export function createIntakePasswordStore(
  payload: Payload,
): PasswordCheckStore {
  return {
    async findPasswordHash(publicId) {
      const { docs } = await payload.find({
        collection: "intake-requests",
        where: { publicId: { equals: publicId } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
        select: { passwordHash: true },
      })
      return docs[0]?.passwordHash as string | undefined
    },
    async getRateLimit(key) {
      const { docs } = await payload.find({
        collection: "intake-rate-limits",
        where: { key: { equals: key } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      const row = docs[0]
      if (!row) return undefined
      return {
        failCount: Number(row.failCount),
        windowStartedAt: new Date(String(row.windowStartedAt)),
        lockedUntil: row.lockedUntil ? new Date(String(row.lockedUntil)) : null,
      }
    },
    async saveRateLimit(key, state: RateLimitState) {
      const data = {
        key,
        failCount: state.failCount,
        windowStartedAt: state.windowStartedAt.toISOString(),
        lockedUntil: state.lockedUntil?.toISOString() ?? null,
      }
      const updated = await payload.update({
        collection: "intake-rate-limits",
        where: { key: { equals: key } },
        data,
        depth: 0,
        overrideAccess: true,
      })
      if (updated.docs.length === 0) {
        await payload.create({
          collection: "intake-rate-limits",
          data,
          depth: 0,
          overrideAccess: true,
        })
      }
    },
  }
}

export async function getIntakePayload() {
  return getPayload({ config })
}

/**
 * 글 비밀번호를 확인한다. 성공하면 열람 토큰 쿠키를 준다.
 * Server Action 안에서만 부른다(쿠키 쓰기는 Server Function·Route Handler 에서만 된다).
 */
export async function verifyIntakePassword(input: {
  publicId: string
  password: string
  ip: string
}): Promise<PasswordCheckResult> {
  const payload = await getIntakePayload()
  const result = await checkIntakePassword(createIntakePasswordStore(payload), {
    ...input,
    now: new Date(),
  })
  if (result.ok && isValidPublicId(input.publicId)) {
    await issueViewToken(input.publicId)
  }
  return result
}

/** 그 글 하나에만 유효한 열람 토큰을 쿠키로 준다(VIEW_TOKEN_MINUTES 분) */
export async function issueViewToken(publicId: PublicId) {
  const expiresAt = Date.now() + VIEW_TOKEN_MINUTES * 60_000
  ;(await cookies()).set(VIEW_COOKIE, signViewToken(publicId, expiresAt), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/intake",
    expires: new Date(expiresAt),
  })
}

/** 지금 요청이 이 글의 유효한 열람 토큰을 가졌는지. 다른 글·만료·변조 토큰은 false */
export async function hasViewToken(publicId: PublicId): Promise<boolean> {
  const token = (await cookies()).get(VIEW_COOKIE)?.value
  return token ? verifyViewToken(token, publicId, Date.now()) : false
}
