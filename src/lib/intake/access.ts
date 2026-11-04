import "server-only"

import config from "@payload-config"
import { sql, type PostgresAdapter } from "@payloadcms/db-postgres"
import { cookies } from "next/headers"
import { getPayload, type Payload } from "payload"

import { isValidPublicId } from "../ids"
import {
  checkIntakePassword,
  type PasswordCheckResult,
  type PasswordCheckStore,
} from "./password-check"
import { VIEW_TOKEN_MINUTES } from "./policy"
import { signViewToken, verifyViewToken } from "./protect"
import type { CounterRow, CounterStore } from "./rate-limit"
import type { PublicId } from "./types"

// 초진 접수 글 비밀번호 확인과 열람 토큰(PRD 13-1). 서버 코드만 부른다.
// 접수 컬렉션은 access 가 전부 false 라, 검사를 이 파일에서 마친 뒤 Local API 를 overrideAccess: true 로 부른다.
// 글 내용 응답은 캐시하지 않는다(부르는 쪽에서 "use cache" 금지).

const VIEW_COOKIE = "dodam_intake_view"

type CounterSqlRow = {
  fail_count: string | number
  window_started_at: string | Date
  locked_until: string | Date | null
}

const toRow = (row: CounterSqlRow): CounterRow => ({
  count: Number(row.fail_count),
  windowStartedAt: new Date(row.window_started_at),
  lockedUntil: row.locked_until ? new Date(row.locked_until) : null,
})

/**
 * 시도 횟수 저장소(intake-rate-limits). 한 키에 한 행이고, 늘리기는 SQL 한 문장(INSERT … ON CONFLICT … RETURNING)이라
 * 병렬 요청도 하나씩 세어진다. 규칙은 rate-limit.ts 의 nextCounter 와 같다. 스키마는 Payload 가 만든 표를 그대로 쓴다.
 */
export function createCounterStore(payload: Payload): CounterStore {
  const db = (payload.db as unknown as PostgresAdapter).drizzle
  return {
    async increment(key, now, rule) {
      const at = now.toISOString()
      const until = new Date(
        now.getTime() + rule.minutes * 60_000,
      ).toISOString()
      const query =
        rule.kind === "window"
          ? sql`
              INSERT INTO intake_rate_limits AS t (key, fail_count, window_started_at, locked_until, updated_at, created_at)
              VALUES (${key}, 1, ${at}::timestamptz, NULL, ${at}::timestamptz, ${at}::timestamptz)
              ON CONFLICT (key) DO UPDATE SET
                fail_count = CASE WHEN t.window_started_at <= ${at}::timestamptz - make_interval(mins => ${rule.minutes})
                  THEN 1 ELSE t.fail_count + 1 END,
                window_started_at = CASE WHEN t.window_started_at <= ${at}::timestamptz - make_interval(mins => ${rule.minutes})
                  THEN ${at}::timestamptz ELSE t.window_started_at END,
                updated_at = ${at}::timestamptz
              RETURNING fail_count, window_started_at, locked_until`
          : sql`
              INSERT INTO intake_rate_limits AS t (key, fail_count, window_started_at, locked_until, updated_at, created_at)
              VALUES (${key}, 1, ${at}::timestamptz,
                CASE WHEN 1 >= ${rule.limit} THEN ${until}::timestamptz ELSE NULL END,
                ${at}::timestamptz, ${at}::timestamptz)
              ON CONFLICT (key) DO UPDATE SET
                fail_count = CASE WHEN t.locked_until IS NOT NULL AND t.locked_until <= ${at}::timestamptz
                  THEN 1 ELSE t.fail_count + 1 END,
                window_started_at = CASE WHEN t.locked_until IS NOT NULL AND t.locked_until <= ${at}::timestamptz
                  THEN ${at}::timestamptz ELSE t.window_started_at END,
                locked_until = CASE
                  WHEN t.locked_until IS NOT NULL AND t.locked_until > ${at}::timestamptz THEN t.locked_until
                  WHEN (CASE WHEN t.locked_until IS NOT NULL AND t.locked_until <= ${at}::timestamptz
                    THEN 1 ELSE t.fail_count + 1 END) >= ${rule.limit} THEN ${until}::timestamptz
                  ELSE NULL END,
                updated_at = ${at}::timestamptz
              RETURNING fail_count, window_started_at, locked_until`
      const result = await db.execute(query)
      return toRow(result.rows[0] as CounterSqlRow)
    },
    async reset(key, now) {
      const at = now.toISOString()
      await db.execute(sql`
        UPDATE intake_rate_limits
        SET fail_count = 0, locked_until = NULL, window_started_at = ${at}::timestamptz, updated_at = ${at}::timestamptz
        WHERE key = ${key}`)
    },
  }
}

/** Payload Local API 로 만든 글 비밀번호 저장소 */
export function createIntakePasswordStore(
  payload: Payload,
): PasswordCheckStore {
  return {
    ...createCounterStore(payload),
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
