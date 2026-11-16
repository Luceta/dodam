// 접수 보호 모듈(PRD 13-1). 키는 테스트용 가짜 값이다.
import { randomBytes } from "node:crypto"

import { beforeEach, describe, expect, it } from "vitest"

import { isValidPublicId } from "../ids"
import {
  createPublicId,
  decryptField,
  encryptField,
  hashBirthDate,
  hashIp,
  hashPassword,
  hashPhone,
  hashPhoneLast4,
  normalizePhone,
  signViewToken,
  verifyPassword,
  verifyViewToken,
} from "./protect"
import type { EncryptedText, PublicId } from "./types"

const key = () => randomBytes(32).toString("base64")

beforeEach(() => {
  process.env.INTAKE_ENCRYPTION_KEY = key()
  process.env.INTAKE_PHONE_HASH_KEY = key()
  process.env.INTAKE_VIEW_TOKEN_KEY = key()
  process.env.INTAKE_IP_HASH_KEY = key()
})

describe("publicId", () => {
  it("22자 base64url 이고 1만 개가 모두 다르다", () => {
    const ids = Array.from({ length: 10_000 }, createPublicId)
    expect(ids.every(isValidPublicId)).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe("필드 암호화", () => {
  it("왕복하고, 같은 평문도 매번 다른 암호문이 된다", () => {
    const a = encryptField("홍길동")
    const b = encryptField("홍길동")
    expect(a).not.toBe(b)
    expect(a).not.toContain("홍길동")
    expect(decryptField(a)).toBe("홍길동")
    expect(decryptField(b)).toBe("홍길동")
  })

  it("태그·암호문이 바뀌면 실패한다", () => {
    const [v, iv, tag, body] = encryptField("900101-1").split(".")
    const flip = (s: string) => (s[0] === "A" ? "B" : "A") + s.slice(1)
    expect(() =>
      decryptField([v, iv, flip(tag), body].join(".") as EncryptedText),
    ).toThrow()
    expect(() =>
      decryptField([v, iv, tag, flip(body)].join(".") as EncryptedText),
    ).toThrow()
    expect(() => decryptField("v1.x" as EncryptedText)).toThrow()
  })

  it("다른 키로는 풀리지 않는다", () => {
    const stored = encryptField("010-0000-0000")
    process.env.INTAKE_ENCRYPTION_KEY = key()
    expect(() => decryptField(stored)).toThrow()
  })

  it("키 길이가 틀리면 변수 이름만 알린다", () => {
    process.env.INTAKE_ENCRYPTION_KEY = "짧은값"
    expect(() => encryptField("x")).toThrow(/INTAKE_ENCRYPTION_KEY/)
  })
})

describe("HMAC", () => {
  it("전화번호는 숫자만 남겨 같은 해시가 된다", () => {
    expect(normalizePhone("010-1234-5678")).toBe("01012345678")
    expect(hashPhone("010-1234-5678")).toBe(hashPhone("01012345678"))
    expect(hashPhone("010-1234-5678")).not.toBe(hashPhone("010-1234-5679"))
  })

  it("전화번호 뒷자리는 전체 번호와 4자리 입력이 같은 해시다", () => {
    expect(hashPhoneLast4("010-1234-5678")).toBe(hashPhoneLast4("5678"))
    expect(hashPhoneLast4("011-987-5678")).toBe(hashPhoneLast4("5678"))
    expect(hashPhoneLast4("010-1234-5678")).not.toBe(hashPhoneLast4("5679"))
  })

  it("생년월일은 주민등록번호 앞 7자리와 6자리 입력이 같은 해시다", () => {
    expect(hashBirthDate("9001011")).toBe(hashBirthDate("900101"))
    expect(hashBirthDate("900101-2")).toBe(hashBirthDate("900101"))
    expect(hashBirthDate("9001021")).not.toBe(hashBirthDate("900101"))
  })

  it("같은 숫자라도 전화번호 뒷자리·생년월일·전체 번호 해시는 서로 다르다", () => {
    const values = [
      hashPhoneLast4("0101"),
      hashBirthDate("0101"),
      hashPhone("0101"),
    ]
    expect(new Set(values).size).toBe(3)
  })

  it("IP 해시는 원문을 담지 않는다", () => {
    expect(hashIp("203.0.113.1")).not.toContain("203")
  })
})

describe("글 비밀번호", () => {
  it("맞는 비밀번호만 통과하고 같은 비밀번호도 salt 로 해시가 다르다", async () => {
    const a = await hashPassword("1234")
    const b = await hashPassword("1234")
    expect(a).not.toBe(b)
    expect(await verifyPassword("1234", a)).toBe(true)
    expect(await verifyPassword("1235", a)).toBe(false)
    expect(await verifyPassword("1234", "깨진값")).toBe(false)
  })
})

describe("열람 토큰", () => {
  const id = "Ab3dEf5hIj7lMn9pQr1tUv" as PublicId
  const other = "Zy8xWv6uTs4rQp2oNm0lKj" as PublicId

  it("같은 글·만료 전·서명 일치일 때만 통과한다", () => {
    const now = 1_000_000
    const token = signViewToken(id, now + 60_000)
    expect(verifyViewToken(token, id, now)).toBe(true)
    expect(verifyViewToken(token, other, now)).toBe(false) // 다른 글
    expect(verifyViewToken(token, id, now + 60_000)).toBe(false) // 만료
    const [a, b] = token.split(".")
    expect(
      verifyViewToken(`${a}.${Number(b) + 1}.${token.split(".")[2]}`, id, now),
    ).toBe(false) // 변조
    process.env.INTAKE_VIEW_TOKEN_KEY = key()
    expect(verifyViewToken(token, id, now)).toBe(false) // 다른 키
  })
})
