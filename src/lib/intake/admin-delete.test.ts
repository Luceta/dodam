// 접수 글 지우기(admin.ts deleteIntakeRequests·deleteAllIntakeRequests). 실제 DB 대신 가짜 payload 로
// 마감 확인, 지우는 순서·조건, 감사 로그, 실패하면 되돌리기를 본다(사용자 요청 2026-11-16: 실제 글은 지우지 않고 시험만).
// Payload 의 조건 삭제는 문서별 실패를 던지지 않고 errors 에 모으므로 가짜도 그렇게 돌려준다(2026-11-16 리뷰).
import type { Payload } from "payload"
import { describe, expect, it } from "vitest"

import { AuditLogs } from "../../collections/AuditLogs"
import { deleteAllIntakeRequests, deleteIntakeRequests } from "./admin"
import type { PublicId } from "./types"

type Call = {
  op: "create" | "delete" | "sql" | "commit" | "rollback"
  collection?: string
  where?: unknown
  data?: Record<string, unknown>
  tx?: unknown
  /** SQL 문(값 자리는 ?)과 값 */
  text?: string
  params?: unknown[]
}

const actor = { id: 1, name: "원장", email: "d@example.test", role: "director" }
const idA = "aaaaaaaaaaaaaaaaaaaaaa" as PublicId
const idB = "bbbbbbbbbbbbbbbbbbbbbb" as PublicId
const idGone = "cccccccccccccccccccccc" as PublicId

/** drizzle sql 템플릿을 문장과 값으로 푼다(중첩·join 포함) */
function flattenSql(query: unknown): { text: string; params: unknown[] } {
  const params: unknown[] = []
  const walk = (chunk: unknown): string => {
    if (chunk && typeof chunk === "object") {
      if ("queryChunks" in chunk)
        return (chunk as { queryChunks: unknown[] }).queryChunks
          .map(walk)
          .join("")
      if (
        "value" in chunk &&
        Array.isArray((chunk as { value: unknown }).value)
      )
        return (chunk as { value: string[] }).value.join("")
    }
    params.push(chunk)
    return "?"
  }
  return { text: walk(query), params }
}

function fakePayload({
  isOpen = false,
  requests = [
    { id: 1, publicId: idA },
    { id: 2, publicId: idB },
  ],
  failOn,
  errorsOn,
}: {
  isOpen?: boolean
  requests?: { id: number; publicId: PublicId }[]
  /** 이 컬렉션을 지울 때 오류를 던진다 */
  failOn?: string
  /** 이 컬렉션을 지울 때 문서별 실패를 errors 로 돌려준다 */
  errorsOn?: string
} = {}) {
  const calls: Call[] = []
  const payload = {
    db: {
      beginTransaction: async () => "tx1",
      commitTransaction: async () => {
        calls.push({ op: "commit" })
      },
      rollbackTransaction: async () => {
        calls.push({ op: "rollback" })
      },
      sessions: {
        tx1: {
          db: {
            execute: async (query: unknown) => {
              calls.push({ op: "sql", tx: "tx1", ...flattenSql(query) })
              return { rows: [] }
            },
          },
        },
      },
    },
    logger: { error: () => {} },
    findGlobal: async () => ({ isOpen }),
    count: async () => ({ totalDocs: requests.length }),
    find: async ({ where }: { where: { publicId: { in: string[] } } }) => ({
      docs: requests.filter((doc) => where.publicId.in.includes(doc.publicId)),
    }),
    create: async ({
      collection,
      data,
      req,
    }: {
      collection: string
      data: Record<string, unknown>
      req?: { transactionID?: unknown }
    }) => {
      calls.push({ op: "create", collection, data, tx: req?.transactionID })
      return data
    },
    delete: async ({
      collection,
      where,
      req,
    }: {
      collection: string
      where: unknown
      req?: { transactionID?: unknown }
    }) => {
      calls.push({ op: "delete", collection, where, tx: req?.transactionID })
      if (collection === failOn) throw new Error("지우기 실패")
      return {
        docs: [],
        errors:
          collection === errorsOn
            ? [{ id: 1, isPublic: false, message: "잠김" }]
            : [],
      }
    },
  }
  return { calls, payload: payload as unknown as Payload }
}

const ops = (calls: Call[]) =>
  calls.map((call) =>
    call.collection ? `${call.op}:${call.collection}` : call.op,
  )
const sqlOf = (calls: Call[]) => calls.filter((call) => call.op === "sql")

describe("deleteAllIntakeRequests(전체 삭제)", () => {
  it("접수가 열려 있으면 설정 행만 잠갔다가 아무것도 지우지 않고 open 을 돌려준다", async () => {
    const { calls, payload } = fakePayload({ isOpen: true })
    await expect(deleteAllIntakeRequests(payload, actor)).resolves.toEqual({
      ok: false,
      reason: "open",
    })
    expect(ops(calls)).toEqual(["sql", "rollback"])
    expect(sqlOf(calls)[0].text).toContain("FOR UPDATE")
  })

  it("마감이면 설정 행을 잠그고 기록을 먼저 남긴 뒤 수정 이력·시도 기록·글을 한 트랜잭션으로 지운다", async () => {
    const { calls, payload } = fakePayload()
    await expect(deleteAllIntakeRequests(payload, actor)).resolves.toEqual({
      ok: true,
      deleted: 2,
    })
    expect(ops(calls)).toEqual([
      "sql",
      "create:audit-logs",
      "sql",
      "delete:intake-request-revisions",
      "sql",
      "delete:intake-requests",
      "commit",
    ])
    expect(
      calls.filter((call) => call.tx !== undefined && call.tx !== "tx1"),
    ).toEqual([])
    // 글 행을 잠근 뒤 이력을 지운다
    expect(sqlOf(calls)[1].text).toBe(
      "SELECT id FROM intake_requests FOR UPDATE",
    )
    expect(calls[1].data).toMatchObject({
      action: "bulk-delete",
      itemCount: 2,
      request: null,
      actor: 1,
      actorEmail: "d@example.test",
      actorRole: "director",
    })
    // 새 글 제출 창 기록(IP 기준)은 남긴다
    expect(sqlOf(calls)[2].text).toContain("NOT starts_with(key, 'submit-')")
  })

  it("지우다 실패하면 모두 되돌리고 오류를 넘긴다", async () => {
    const { calls, payload } = fakePayload({ failOn: "intake-requests" })
    await expect(deleteAllIntakeRequests(payload, actor)).rejects.toThrow()
    expect(ops(calls)).toContain("rollback")
    expect(ops(calls)).not.toContain("commit")
  })
})

describe("deleteIntakeRequests(글 삭제·선택 삭제)", () => {
  it("고른 글만 지우고, 같은 글을 두 번 골라도 한 번이며, 없는 글은 건너뛴다", async () => {
    const { calls, payload } = fakePayload()
    await expect(
      deleteIntakeRequests(payload, [idA, idA, idGone], actor),
    ).resolves.toBe(1)
    expect(ops(calls)).toEqual([
      "create:audit-logs",
      "sql",
      "delete:intake-request-revisions",
      "sql",
      "delete:intake-requests",
      "commit",
    ])
    expect(calls[0].data).toMatchObject({
      action: "delete",
      itemCount: 1,
      request: null,
    })
    // 글 행을 잠근 뒤(작성자 수정과 겹치지 않게) 이력 → 글 순서로 지운다
    expect(sqlOf(calls)[0].text).toBe(
      "SELECT id FROM intake_requests WHERE id IN (?) FOR UPDATE",
    )
    expect(sqlOf(calls)[0].params).toEqual([1])
    expect(calls[2].where).toEqual({ request: { in: [1] } })
    expect(calls[4].where).toEqual({ id: { in: [1] } })
  })

  it("시도 기록은 정확한 키(post.{id})와 접두사({id}.)로만 지운다(부분 일치 아님)", async () => {
    const { calls, payload } = fakePayload()
    await deleteIntakeRequests(payload, [idA], actor)
    const [, rateLimits] = sqlOf(calls)
    expect(rateLimits.text).toBe(
      "DELETE FROM intake_rate_limits WHERE key = ? OR starts_with(key, ?)",
    )
    expect(rateLimits.params).toEqual([`post.${idA}`, `${idA}.`])
  })

  it("여러 건은 지운 수만큼 기록한다", async () => {
    const { calls, payload } = fakePayload()
    await expect(
      deleteIntakeRequests(payload, [idA, idB], actor),
    ).resolves.toBe(2)
    expect(calls[0].data).toMatchObject({ itemCount: 2 })
    expect(sqlOf(calls)[0].params).toEqual([1, 2])
    expect(calls[4].where).toEqual({ id: { in: [1, 2] } })
  })

  it("고른 글이 없거나 이미 다 지워졌으면 기록도 남기지 않는다", async () => {
    const empty = fakePayload()
    await expect(deleteIntakeRequests(empty.payload, [], actor)).resolves.toBe(
      0,
    )
    expect(empty.calls).toEqual([])

    const gone = fakePayload()
    await expect(
      deleteIntakeRequests(gone.payload, [idGone], actor),
    ).resolves.toBe(0)
    expect(ops(gone.calls)).toEqual(["commit"])
  })

  it("수정 이력을 지우다 실패하면 글도 남기고 되돌린다", async () => {
    const { calls, payload } = fakePayload({
      failOn: "intake-request-revisions",
    })
    await expect(deleteIntakeRequests(payload, [idA], actor)).rejects.toThrow()
    expect(ops(calls)).not.toContain("delete:intake-requests")
    expect(ops(calls)).toContain("rollback")
  })

  it("일부 글만 지워지고 errors 가 돌아오면(문서별 실패) 던지고 되돌린다", async () => {
    const { calls, payload } = fakePayload({ errorsOn: "intake-requests" })
    await expect(
      deleteIntakeRequests(payload, [idA, idB], actor),
    ).rejects.toThrow("지우지 못했습니다")
    expect(ops(calls)).toContain("rollback")
    expect(ops(calls)).not.toContain("commit")
  })
})

describe("작성자 본인 삭제(deleteIntakeRequests 의 author)", () => {
  it("계정 없이 '작성자 삭제' 한 건을 남기고 관리자 삭제와 같이 지운다", async () => {
    const { calls, payload } = fakePayload()
    await expect(deleteIntakeRequests(payload, [idA], "author")).resolves.toBe(
      1,
    )
    expect(ops(calls)).toEqual([
      "create:audit-logs",
      "sql",
      "delete:intake-request-revisions",
      "sql",
      "delete:intake-requests",
      "commit",
    ])
    expect(calls[0].data).toMatchObject({
      action: "author-delete",
      itemCount: 1,
    })
    expect(calls[0].data).not.toHaveProperty("actor")
    expect(calls[0].data).not.toHaveProperty("actorEmail")
  })
})

describe("감사 로그 저장 규칙(AuditLogs beforeChange)", () => {
  const hook = AuditLogs.hooks?.beforeChange?.[0] as unknown as (args: {
    data: Record<string, unknown>
    operation: string
  }) => unknown

  it("계정 없는 새 기록은 작성자 수정·작성자 삭제만 받는다", () => {
    expect(() =>
      hook({ data: { action: "author-delete" }, operation: "create" }),
    ).not.toThrow()
    expect(() =>
      hook({ data: { action: "delete" }, operation: "create" }),
    ).toThrow()
    expect(() =>
      hook({
        data: { action: "delete", actor: 1, actorEmail: "d@example.test" },
        operation: "create",
      }),
    ).not.toThrow()
  })
})
