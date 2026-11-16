// 관리자 Server Action 의 권한 거절·입력 거절(actions.ts). 권한 판정 함수(staff-access.ts)는 role-matrix.test 가 보고,
// 여기서는 액션이 그 판정을 실제로 거쳐 DB 함수를 부르지 않는지를 본다(2026-11-16 리뷰: 액션 연결은 검사되지 않았다).
// payload.auth 와 DB 함수는 가짜로 바꾼다. 환경변수 키는 테스트용 가짜 값이다.
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  deleteIntakeRequest: vi.fn(),
  deleteIntakeRequests: vi.fn(),
  deleteAllIntakeRequests: vi.fn(),
  writeIntakeReply: vi.fn(),
  fillIntakeSearchHashes: vi.fn(),
  createStaffUser: vi.fn(),
}))

vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("@/lib/intake/access", () => ({
  getIntakePayload: async () => ({
    auth: mocks.auth,
    logger: { error: () => {} },
  }),
}))
vi.mock("@/lib/intake/admin", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/intake/admin")>()),
  deleteIntakeRequest: mocks.deleteIntakeRequest,
  deleteIntakeRequests: mocks.deleteIntakeRequests,
  deleteAllIntakeRequests: mocks.deleteAllIntakeRequests,
  writeIntakeReply: mocks.writeIntakeReply,
  fillIntakeSearchHashes: mocks.fillIntakeSearchHashes,
}))
vi.mock("@/lib/staff", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/staff")>()),
  createStaffUser: mocks.createStaffUser,
}))

import {
  createStaffAccount,
  deleteAllIntakePosts,
  deleteIntakePost,
  deleteSelectedIntakePosts,
  hashIntakeSearch,
  saveIntakeReply,
} from "./actions"

const key = (fill: number) => Buffer.alloc(32, fill).toString("base64")
process.env.INTAKE_ENCRYPTION_KEY = key(1)
process.env.INTAKE_PHONE_HASH_KEY = key(2)
process.env.INTAKE_VIEW_TOKEN_KEY = key(3)
process.env.INTAKE_IP_HASH_KEY = key(4)

const userOf = (role: string) => ({
  id: 7,
  collection: "users",
  isActive: true,
  role,
  email: `${role}@example.test`,
  name: role,
})
const loginAs = (role: string | null) =>
  mocks.auth.mockResolvedValue({ user: role ? userOf(role) : null })
const validId = "aaaaaaaaaaaaaaaaaaaaaa"

beforeEach(() => {
  vi.clearAllMocks()
  mocks.deleteIntakeRequest.mockResolvedValue(true)
  mocks.deleteIntakeRequests.mockResolvedValue(1)
  mocks.deleteAllIntakeRequests.mockResolvedValue({ ok: true, deleted: 1 })
  mocks.writeIntakeReply.mockResolvedValue(true)
  mocks.createStaffUser.mockResolvedValue("created")
})

describe("접수 글 지우기 액션의 권한", () => {
  it("직원은 글 삭제·선택 삭제·전체 삭제 모두 거절되고 DB 함수가 불리지 않는다", async () => {
    loginAs("staff")
    const refused = { ok: false, message: "원장·관리자만 지울 수 있습니다." }
    await expect(deleteIntakePost(validId)).resolves.toEqual(refused)
    await expect(deleteSelectedIntakePosts([validId])).resolves.toEqual(refused)
    await expect(deleteAllIntakePosts()).resolves.toEqual(refused)
    expect(mocks.deleteIntakeRequest).not.toHaveBeenCalled()
    expect(mocks.deleteIntakeRequests).not.toHaveBeenCalled()
    expect(mocks.deleteAllIntakeRequests).not.toHaveBeenCalled()
  })

  it("로그인하지 않았으면 거절된다", async () => {
    loginAs(null)
    await expect(deleteIntakePost(validId)).resolves.toMatchObject({
      ok: false,
    })
    expect(mocks.deleteIntakeRequest).not.toHaveBeenCalled()
  })

  it("원장·관리자는 지울 수 있고 감사 로그용 계정 정보를 넘긴다", async () => {
    loginAs("manager")
    await expect(deleteIntakePost(validId)).resolves.toEqual({ ok: true })
    expect(mocks.deleteIntakeRequest).toHaveBeenCalledWith(
      expect.anything(),
      validId,
      expect.objectContaining({ id: 7, role: "manager" }),
    )
  })

  it("형식이 틀린 글 주소·너무 많은 선택은 DB 를 건드리지 않고 거절한다", async () => {
    loginAs("director")
    await expect(deleteIntakePost("not-an-id")).resolves.toEqual({
      ok: false,
      message: "이미 지워진 글입니다.",
    })
    await expect(
      deleteSelectedIntakePosts(Array.from({ length: 101 }, () => validId)),
    ).resolves.toMatchObject({ ok: false })
    await expect(deleteSelectedIntakePosts([])).resolves.toEqual({
      ok: false,
      message: "지울 글을 골라 주세요.",
    })
    expect(mocks.deleteIntakeRequest).not.toHaveBeenCalled()
    expect(mocks.deleteIntakeRequests).not.toHaveBeenCalled()
  })

  it("접수가 열려 있으면 전체 삭제는 먼저 마감하라고 알린다", async () => {
    loginAs("director")
    mocks.deleteAllIntakeRequests.mockResolvedValue({
      ok: false,
      reason: "open",
    })
    await expect(deleteAllIntakePosts()).resolves.toEqual({
      ok: false,
      message: "접수가 열려 있습니다. 접수를 마감한 뒤에 지워 주세요.",
    })
  })
})

describe("병원 답변 액션", () => {
  it("로그인하지 않았으면 다시 로그인하라고 하고 저장하지 않는다", async () => {
    loginAs(null)
    await expect(saveIntakeReply(validId, "안녕하세요")).resolves.toEqual({
      ok: false,
      message: "다시 로그인해 주세요.",
    })
    expect(mocks.writeIntakeReply).not.toHaveBeenCalled()
  })

  it("직원도 답할 수 있다", async () => {
    loginAs("staff")
    await expect(saveIntakeReply(validId, "안녕하세요")).resolves.toEqual({
      ok: true,
    })
    expect(mocks.writeIntakeReply).toHaveBeenCalledTimes(1)
  })
})

describe("찾기 액션", () => {
  it("뒷자리·생년월일로 찾을 때만 빈 해시를 채우고, 전체 번호는 채우지 않는다", async () => {
    loginAs("staff")
    const last4 = await hashIntakeSearch({ phone: "1234", birth: "" })
    expect(last4).toMatchObject({ ok: true })
    expect(mocks.fillIntakeSearchHashes).toHaveBeenCalledTimes(1)

    const full = await hashIntakeSearch({ phone: "010-1234-5678", birth: "" })
    expect(full).toMatchObject({
      ok: true,
      search: { phoneLast4Hash: undefined },
    })
    expect(mocks.fillIntakeSearchHashes).toHaveBeenCalledTimes(1)
  })

  it("틀린 입력은 해시를 만들지 않고 칸과 안내를 돌려준다", async () => {
    loginAs("staff")
    await expect(hashIntakeSearch({ phone: "12", birth: "" })).resolves.toEqual(
      {
        ok: false,
        field: "phone",
        message: "전화번호는 전체 번호나 뒷자리 4자리로 입력해 주세요.",
      },
    )
  })
})

describe("계정 만들기 액션", () => {
  it("원장이 아니면 만들지 않는다", async () => {
    loginAs("manager")
    await expect(
      createStaffAccount({
        email: "new@example.test",
        name: "새 직원",
        role: "staff",
        password: "longenoughpassword",
      }),
    ).resolves.toEqual({ ok: false })
    expect(mocks.createStaffUser).not.toHaveBeenCalled()
  })

  it("원장은 만들 수 있다", async () => {
    loginAs("director")
    await expect(
      createStaffAccount({
        email: "new@example.test",
        name: "새 직원",
        role: "staff",
        password: "longenoughpassword",
      }),
    ).resolves.toEqual({ ok: true, result: "created" })
  })
})
