import "server-only"

import config from "@payload-config"
import { sql, type PostgresAdapter } from "@payloadcms/db-postgres"
import { getPayload, type Payload } from "payload"

import { logActionError } from "../action-log"
import {
  checkIntakePassword,
  type PasswordCheckResult,
  type PasswordCheckStore,
} from "./password-check"
import { COUNTER_RETENTION_MINUTES, VIEW_TOKEN_MINUTES } from "./policy"
import { signViewToken, verifyViewToken } from "./protect"
import type { CounterRow, CounterStore } from "./rate-limit"
import type { PublicId } from "./types"

// 초진 접수 글 비밀번호 확인과 수정 저장 권한값(PRD 13-1). 서버 코드만 부른다.
// 접수 컬렉션은 access 가 전부 false 라, 검사를 이 파일에서 마친 뒤 Local API 를 overrideAccess: true 로 부른다.
// 글 내용 응답은 캐시하지 않는다(부르는 쪽에서 "use cache" 금지).
// 글 보기는 들어올 때마다 비밀번호를 받는다(사용자 결정 2026-11-14: 글은 캐시 없이, 게시판 목록만 예외).
// 그래서 열람 토큰 쿠키는 쓰지 않는다. 쿠키가 있으면 새로 고침·뒤로 가기·다시 들어오기에서 본문이 다시 보였다.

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

/**
 * 지난 시도 횟수 행을 지운다. 잠금이 끝났고(또는 없고) 마지막 갱신 뒤 COUNTER_RETENTION_MINUTES 가 지난 행만 지우므로
 * 아직 세는 중인 창·잠금에는 영향이 없다. 비밀번호 확인과 새 글 제출 때마다 한 문장으로 돌려 표가 쌓이지 않게 한다
 * (별도 예약 작업 없음, updated_at 인덱스 사용). 실패해도 본 작업을 막지 않는다.
 */
export async function pruneExpiredCounters(payload: Payload, now: Date) {
  const db = (payload.db as unknown as PostgresAdapter).drizzle
  const at = now.toISOString()
  try {
    await db.execute(sql`
      DELETE FROM intake_rate_limits
      WHERE (locked_until IS NULL OR locked_until <= ${at}::timestamptz)
        AND updated_at <= ${at}::timestamptz - make_interval(mins => ${COUNTER_RETENTION_MINUTES})`)
  } catch (error) {
    logActionError(payload, "시도 횟수 행 정리", error)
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

/** 글 비밀번호를 확인한다(시도 제한 포함). 성공해도 쿠키는 주지 않는다 */
export async function verifyIntakePassword(input: {
  publicId: string
  password: string
  ip: string
}): Promise<PasswordCheckResult> {
  const payload = await getIntakePayload()
  const now = new Date()
  const result = await checkIntakePassword(createIntakePasswordStore(payload), {
    ...input,
    now,
  })
  await pruneExpiredCounters(payload, now)
  return result
}

/**
 * 비밀번호를 확인한 응답에만 담아 보내는 수정 저장 권한값. 그 글 하나에만, VIEW_TOKEN_MINUTES 분 동안 유효한
 * HMAC 서명이다(protect.ts signViewToken). 쿠키·주소·브라우저 저장소에 두지 않고 화면 상태로만 들고 있다가
 * 저장할 때 폼 값으로 돌려보낸다. 화면을 떠나거나 새로 고치면 사라져 다시 비밀번호를 받는다.
 */
export function issueEditGrant(publicId: PublicId): string {
  return signViewToken(publicId, Date.now() + VIEW_TOKEN_MINUTES * 60_000)
}

/** 저장 요청의 권한값이 이 글의 것이고 만료 전인지. 없음·다른 글·만료·변조는 false */
export function isValidEditGrant(grant: string, publicId: PublicId): boolean {
  return grant !== "" && verifyViewToken(grant, publicId, Date.now())
}
