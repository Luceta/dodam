// 접수 글 지우기(admin.ts deleteIntakeRequests·deleteAllIntakeRequests). 실제 DB 대신 가짜 payload 로
// 마감 확인, 지우는 순서·조건, 감사 로그, 실패하면 되돌리기를 본다(사용자 요청 2026-11-16: 실제 글은 지우지 않고 시험만).
import type { Payload } from "payload"
import { describe, expect, it } from "vitest"

import { AuditLogs } from "../../collections/AuditLogs"
import { deleteAllIntakeRequests, deleteIntakeRequests } from "./admin"
import type { PublicId } from "./types"

type Call = {
  op: "create" | "delete" | "commit" | "rollback"
  collection?: string
  where?: unknown
  data?: Record<string, unknown>
  tx?: unknown
}

const actor = { id: 1, name: "원장", email: "d@example.test", role: "director" }
const idA = "aaaaaaaaaaaaaaaaaaaaaa" as PublicId
const idB = "bbbbbbbbbbbbbbbbbbbbbb" as PublicId
const idGone = "cccccccccccccccccccccc" as PublicId

function fakePayload({
  isOpen = false,
  requests = [
    { id: 1, publicId: idA },
    { id: 2, publicId: idB },
  ],
  failOn,
}: {
  isOpen?: boolean
  requests?: { id: number; publicId: PublicId }[]
  /** 이 컬렉션을 지울 때 오류를 낸다 */
  failOn?: string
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
    },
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
      return { docs: [], errors: [] }
    },
  }
  return { calls, payload: payload as unknown as Payload }
}

const ops = (calls: Call[]) =>
  calls.map((call) =>
    call.collection ? `${call.op}:${call.collection}` : call.op,
  )

describe("deleteAllIntakeRequests(전체 삭제)", () => {
  it("접수가 열려 있으면 아무것도 지우지 않고 open 을 돌려준다", async () => {
    const { calls, payload } = fakePayload({ isOpen: true })
    await expect(deleteAllIntakeRequests(payload, actor)).resolves.toEqual({
      ok: false,
      reason: "open",
    })
    expect(ops(calls)).toEqual(["commit"])
  })

  it("마감이면 기록을 먼저 남기고 수정 이력·시도 기록·글을 한 트랜잭션으로 지운다", async () => {
    const { calls, payload } = fakePayload()
    await expect(deleteAllIntakeRequests(payload, actor)).resolves.toEqual({
      ok: true,
      deleted: 2,
    })
    expect(ops(calls)).toEqual([
      "create:audit-logs",
      "delete:intake-request-revisions",
      "delete:intake-rate-limits",
      "delete:intake-requests",
      "commit",
    ])
    expect(
      calls.filter((call) => call.tx !== undefined && call.tx !== "tx1"),
    ).toEqual([])
    expect(calls[0].data).toMatchObject({
      action: "bulk-delete",
      itemCount: 2,
      request: null,
      actor: 1,
      actorEmail: "d@example.test",
      actorRole: "director",
    })
    // 새 글 제출 창 기록(IP 기준)은 남긴다
    expect(calls[2].where).toEqual({ key: { not_like: "submit-" } })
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
      "delete:intake-request-revisions",
      "delete:intake-rate-limits",
      "delete:intake-requests",
      "commit",
    ])
    expect(calls[0].data).toMatchObject({
      action: "delete",
      itemCount: 1,
      request: null,
    })
    expect(calls[1].where).toEqual({ request: { in: [1] } })
    expect(calls[2].where).toEqual({ or: [{ key: { like: idA } }] })
    expect(calls[3].where).toEqual({ id: { in: [1] } })
  })

  it("여러 건은 지운 수만큼 기록한다", async () => {
    const { calls, payload } = fakePayload()
    await expect(
      deleteIntakeRequests(payload, [idA, idB], actor),
    ).resolves.toBe(2)
    expect(calls[0].data).toMatchObject({ itemCount: 2 })
    expect(calls[3].where).toEqual({ id: { in: [1, 2] } })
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
})

describe("작성자 본인 삭제(deleteIntakeRequests 의 author)", () => {
  it("계정 없이 '작성자 삭제' 한 건을 남기고 관리자 삭제와 같이 지운다", async () => {
    const { calls, payload } = fakePayload()
    await expect(deleteIntakeRequests(payload, [idA], "author")).resolves.toBe(
      1,
    )
    expect(ops(calls)).toEqual([
      "create:audit-logs",
      "delete:intake-request-revisions",
      "delete:intake-rate-limits",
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
