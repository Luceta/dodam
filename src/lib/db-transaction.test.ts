// 공용 트랜잭션 도우미(db-transaction.ts). 실제 DB 대신 가짜 payload 로 커밋·되돌리기 규칙과 세션 없을 때의 동작을 본다.
import type { Payload } from "payload"
import { describe, expect, it } from "vitest"

import {
  lockInTransaction,
  transactionDb,
  withTransaction,
} from "./db-transaction"

function fakePayload({
  transactionId = "tx1" as string | null,
  withSession = true,
} = {}) {
  const calls: string[] = []
  const executed: unknown[] = []
  const payload = {
    db: {
      beginTransaction: async () => transactionId,
      commitTransaction: async () => {
        calls.push("commit")
      },
      rollbackTransaction: async () => {
        calls.push("rollback")
      },
      sessions: withSession
        ? {
            tx1: {
              db: {
                execute: async (query: unknown) => {
                  executed.push(query)
                },
              },
            },
          }
        : {},
    },
  }
  return { calls, executed, payload: payload as unknown as Payload }
}

describe("withTransaction", () => {
  it("run 이 값을 돌려주면 커밋하고 같은 transactionID 를 넘긴다", async () => {
    const { calls, payload } = fakePayload()
    const result = await withTransaction(payload, async (req) => {
      expect(req.transactionID).toBe("tx1")
      return 3
    })
    expect(result).toBe(3)
    expect(calls).toEqual(["commit"])
  })

  it("run 이 { ok: false } 를 돌려주면 되돌린다(저장 거절)", async () => {
    const { calls, payload } = fakePayload()
    const result = await withTransaction(payload, async () => ({
      ok: false as const,
      message: "거절",
    }))
    expect(result).toEqual({ ok: false, message: "거절" })
    expect(calls).toEqual(["rollback"])
  })

  it("run 이 던지면 되돌리고 오류를 그대로 넘긴다", async () => {
    const { calls, payload } = fakePayload()
    await expect(
      withTransaction(payload, async () => {
        throw new Error("실패")
      }),
    ).rejects.toThrow("실패")
    expect(calls).toEqual(["rollback"])
  })

  it("트랜잭션을 열지 못하면 run 을 실행하지 않고 던진다(반쯤 저장되지 않게)", async () => {
    const { calls, payload } = fakePayload({ transactionId: null })
    let ran = false
    await expect(
      withTransaction(payload, async () => {
        ran = true
      }),
    ).rejects.toThrow("트랜잭션")
    expect(ran).toBe(false)
    expect(calls).toEqual([])
  })

  it("run 도중 Payload 가 트랜잭션을 끝냈으면(req.transactionID 사라짐) 커밋하지 않고 던진다", async () => {
    const { calls, payload } = fakePayload()
    await expect(
      withTransaction(payload, async (req) => {
        delete req.transactionID
        return "값"
      }),
    ).rejects.toThrow("중간에 끝났습니다")
    expect(calls).toEqual(["rollback"])
  })

  it("user 를 넘기면 req 에 함께 실린다(컬렉션 접근 규칙 검사용)", async () => {
    const { payload } = fakePayload()
    const user = { id: 1, collection: "users" } as never
    await withTransaction(
      payload,
      async (req) => {
        expect(req.user).toBe(user)
      },
      { user },
    )
  })
})

describe("transactionDb·lockInTransaction", () => {
  it("그 트랜잭션의 세션 연결로 잠금 SQL 을 실행한다", async () => {
    const { executed, payload } = fakePayload()
    await withTransaction(payload, async (req) => {
      await lockInTransaction(payload, req, 42)
    })
    expect(executed).toHaveLength(1)
  })

  it("세션이 없으면 트랜잭션 밖 연결로 넘어가지 않고 던진다", async () => {
    const { payload } = fakePayload({ withSession: false })
    await expect(
      transactionDb(payload, { transactionID: "tx1" }),
    ).rejects.toThrow("트랜잭션 연결")
    await expect(transactionDb(payload, {})).rejects.toThrow("트랜잭션 연결")
  })
})
