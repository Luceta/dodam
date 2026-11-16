import { sql, type PostgresAdapter } from "@payloadcms/db-postgres"
import type { Payload, PayloadRequest } from "payload"

// 서버 코드가 함께 쓰는 트랜잭션 도우미. 전에는 초진 접수·콘텐츠 저장·계정 관리가 뜻이 조금씩 다른 도우미를 따로 가져
// "트랜잭션을 못 열면 그냥 실행"하거나 세션이 없을 때 트랜잭션 밖 연결로 넘어가는 곳이 있었다(2026-11-16 리뷰).
// 규칙은 하나다: 트랜잭션을 열지 못하면 실행하지 않고 던진다(반쯤 저장되지 않게). run 이 던지거나
// { ok: false } 를 돌려주면 되돌리고, 그 밖에는 커밋한다. Local API 에 같은 req 를 넘기면 Payload 는 이 트랜잭션에 쓴다.
// Payload CLI 스크립트도 쓸 수 있게 server-only 는 import 하지 않는다.

export type TransactionReq = Partial<PayloadRequest>

/** run 의 결과가 { ok: false } 꼴이면 되돌린다(저장 거절) */
function isRefusal(result: unknown): boolean {
  return (
    typeof result === "object" &&
    result !== null &&
    "ok" in result &&
    (result as { ok: unknown }).ok === false
  )
}

export async function withTransaction<T>(
  payload: Payload,
  run: (req: TransactionReq) => Promise<T>,
  options: { user?: PayloadRequest["user"] } = {},
): Promise<T> {
  const transactionID = await payload.db.beginTransaction()
  if (transactionID === null || transactionID === undefined)
    throw new Error("트랜잭션을 시작하지 못했습니다.")
  const req: TransactionReq = { transactionID, user: options.user }
  try {
    const result = await run(req)
    // Payload 는 작업이 실패하면 req.transactionID 를 지운다(killTransaction). run 이 그 오류를 삼켰다면
    // 그 뒤의 쓰기는 트랜잭션 밖에서 저장됐을 수 있으므로 커밋하지 않고 알린다
    if (req.transactionID === undefined)
      throw new Error("트랜잭션이 중간에 끝났습니다.")
    if (isRefusal(result)) await payload.db.rollbackTransaction(transactionID)
    else await payload.db.commitTransaction(transactionID)
    return result
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID).catch(() => {})
    throw error
  }
}

/**
 * 그 트랜잭션의 drizzle 연결. 원시 SQL(잠금, 조건부 UPDATE)은 이걸로 실행해야 같은 트랜잭션 안에서 돈다.
 * 세션이 없으면 트랜잭션 밖 연결로 조용히 넘어가지 않고 던진다
 */
export async function transactionDb(payload: Payload, req: TransactionReq) {
  const adapter = payload.db as unknown as PostgresAdapter
  const session = req.transactionID
    ? adapter.sessions[await req.transactionID]
    : undefined
  if (!session) throw new Error("트랜잭션 연결이 없습니다.")
  return session.db
}

/** 트랜잭션이 끝날 때 풀리는 잠금(pg_advisory_xact_lock). 같은 키끼리는 앞 트랜잭션이 끝난 뒤 이어서 돈다 */
export async function lockInTransaction(
  payload: Payload,
  req: TransactionReq,
  key: number,
): Promise<void> {
  const db = await transactionDb(payload, req)
  await db.execute(sql`SELECT pg_advisory_xact_lock(${key})`)
}
