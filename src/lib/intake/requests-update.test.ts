// 작성자 수정(requests.ts updateIntakeRequest)의 세 결과(saved·conflict·missing)와 트랜잭션 경계.
// 실제 DB 대신 가짜 payload 로 본다. 선점 UPDATE 는 세션 연결(transactionDb)로 돌고, 실패하면 아무것도 쓰지 않고 되돌린다.
// 키는 테스트용 가짜 값이다.
import type { Payload } from "payload"
import { beforeEach, describe, expect, it, vi } from "vitest"

const key = (fill: number) => Buffer.alloc(32, fill).toString("base64")
process.env.INTAKE_ENCRYPTION_KEY = key(1)
process.env.INTAKE_PHONE_HASH_KEY = key(2)
process.env.INTAKE_VIEW_TOKEN_KEY = key(3)
process.env.INTAKE_IP_HASH_KEY = key(4)

const state = vi.hoisted(() => ({ payload: undefined as unknown }))
vi.mock("./access", () => ({ getIntakePayload: async () => state.payload }))

import { encryptField } from "./protect"
import { updateIntakeRequest } from "./requests"
import type { PublicId } from "./types"

const publicId = "aaaaaaaaaaaaaaaaaaaaaa" as PublicId
const input = {
  title: "고친 제목",
  isSecret: true,
  name: "홍길동",
  residentIdFront7: "900101",
  phone: "010-1234-5678",
  memo: "",
  consentAgreed: true as const,
  consentVersion: 1,
  submissionKey: "x",
}

function fakePayload({
  claimed,
  exists = true,
}: {
  claimed: boolean
  exists?: boolean
}) {
  const calls: string[] = []
  const doc = {
    id: 1,
    publicId,
    title: "원래 제목",
    status: "waiting",
    receivedAt: "2026-11-16T00:00:00.000Z",
    name: encryptField("홍길동"),
    residentIdFront7: encryptField("900101"),
    phone: encryptField("010-1111-2222"),
    editCount: 0,
    isSecret: true,
  }
  const payload = {
    db: {
      beginTransaction: async () => "tx1",
      commitTransaction: async () => {
        calls.push("commit")
      },
      rollbackTransaction: async () => {
        calls.push("rollback")
      },
      sessions: {
        tx1: {
          db: {
            execute: async () => {
              calls.push("claim")
              return { rows: claimed ? [{ id: 1 }] : [] }
            },
          },
        },
      },
    },
    find: async ({ req }: { req?: { transactionID?: string } }) => {
      calls.push(req?.transactionID ? "find(tx)" : "find")
      return { docs: exists ? [doc] : [] }
    },
    create: async ({ collection }: { collection: string }) => {
      calls.push(`create:${collection}`)
      return {}
    },
    count: async () => {
      calls.push("count")
      return { totalDocs: 0 }
    },
    update: async ({
      collection,
      data,
    }: {
      collection: string
      data: Record<string, unknown>
    }) => {
      calls.push(`update:${collection}`)
      return data
    },
  }
  return { calls, payload: payload as unknown as Payload }
}

beforeEach(() => {
  state.payload = undefined
})

describe("updateIntakeRequest", () => {
  it("행을 선점하면 수정 이력 → 본문 저장 → 커밋 순서로 한 트랜잭션에서 저장한다", async () => {
    const fake = fakePayload({ claimed: true })
    state.payload = fake.payload
    await expect(
      updateIntakeRequest(publicId, input, new Date(), 0),
    ).resolves.toBe("saved")
    expect(fake.calls).toEqual([
      "claim",
      "find(tx)",
      "create:intake-request-revisions",
      "count",
      "update:intake-requests",
      "commit",
    ])
  })

  it("다른 저장이 먼저 끝나(editCount 가 달라) 선점에 실패하면 아무것도 쓰지 않고 conflict 다", async () => {
    const fake = fakePayload({ claimed: false })
    state.payload = fake.payload
    await expect(
      updateIntakeRequest(publicId, input, new Date(), 0),
    ).resolves.toBe("conflict")
    expect(fake.calls).toEqual(["claim", "rollback", "find"])
  })

  it("그 사이 글이 지워졌으면 missing 이다", async () => {
    const fake = fakePayload({ claimed: false, exists: false })
    state.payload = fake.payload
    await expect(
      updateIntakeRequest(publicId, input, new Date(), 0),
    ).resolves.toBe("missing")
    expect(fake.calls).toEqual(["claim", "rollback", "find"])
  })
})
