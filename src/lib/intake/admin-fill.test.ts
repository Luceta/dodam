// 예전 글의 빈 검색 해시 채우기(admin.ts fillIntakeSearchHashes). 실제 DB 대신 가짜 payload 로
// "아직 비어 있을 때만" 쓰는 조건과, 한 글이 실패해도 나머지를 채우는지 본다. 키는 테스트용 가짜 값이다.
import type { Payload } from "payload"
import { describe, expect, it } from "vitest"

const key = (fill: number) => Buffer.alloc(32, fill).toString("base64")
process.env.INTAKE_ENCRYPTION_KEY = key(1)
process.env.INTAKE_PHONE_HASH_KEY = key(2)
process.env.INTAKE_VIEW_TOKEN_KEY = key(3)
process.env.INTAKE_IP_HASH_KEY = key(4)

import { fillIntakeSearchHashes } from "./admin"
import { encryptField, hashBirthDate, hashPhoneLast4 } from "./protect"

/** drizzle sql 템플릿을 문장과 값으로 푼다 */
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
  return { text: walk(query).replace(/\s+/g, " ").trim(), params }
}

function fakePayload(docs: Record<string, unknown>[], failId?: number) {
  const updates: { text: string; params: unknown[] }[] = []
  const logs: string[] = []
  const payload = {
    find: async () => ({ docs }),
    logger: { error: (line: string) => logs.push(line) },
    db: {
      drizzle: {
        execute: async (query: unknown) => {
          const flat = flattenSql(query)
          if (flat.params.includes(failId)) throw new Error("그 사이 지워짐")
          updates.push(flat)
          return { rows: [] }
        },
      },
    },
  }
  return { updates, logs, payload: payload as unknown as Payload }
}

const doc = (id: number, phone: string, birth: string) => ({
  id,
  phone: encryptField(phone),
  residentIdFront7: encryptField(birth),
})

describe("fillIntakeSearchHashes", () => {
  it("글마다 해시가 아직 비어 있을 때만 쓴다(그 사이 작성자가 고친 새 해시를 덮어쓰지 않는다)", async () => {
    const { updates, payload } = fakePayload([
      doc(1, "010-1111-2222", "900101"),
    ])
    await fillIntakeSearchHashes(payload)
    expect(updates).toHaveLength(1)
    expect(updates[0].text).toBe(
      "UPDATE intake_requests SET phone_last4_hash = ?, birth_date_hash = ? WHERE id = ? AND (phone_last4_hash IS NULL OR birth_date_hash IS NULL)",
    )
    expect(updates[0].params).toEqual([
      hashPhoneLast4("2222"),
      hashBirthDate("900101"),
      1,
    ])
  })

  it("한 글이 실패해도(복호화·그 사이 삭제) 로그만 남기고 나머지는 채운다", async () => {
    const { updates, logs, payload } = fakePayload(
      [
        { id: 1, phone: "망가진 암호문", residentIdFront7: "망가짐" },
        doc(2, "010-3333-4444", "850315"),
        doc(3, "010-5555-6666", "920720"),
      ],
      2,
    )
    await expect(fillIntakeSearchHashes(payload)).resolves.toBeUndefined()
    expect(updates.map(({ params }) => params[2])).toEqual([3])
    expect(logs).toHaveLength(2)
    for (const line of logs) expect(line).toContain("검색 해시 채우기 실패")
  })
})
