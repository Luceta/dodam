import "server-only"

import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto"
import { promisify } from "node:util"

import { getIntakeKeys } from "../env"
import { isValidPublicId } from "../ids"
import type { EncryptedText, PublicId } from "./types"

// 초진 접수 보호 모듈(PRD 13-1). 서버 코드에서만 쓴다.
// 오류 메시지와 로그에 평문·키·해시를 넣지 않는다.

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>

// ---------------------------------------------------------------------------
// 키
// ---------------------------------------------------------------------------

type KeyName = "encryptionKey" | "phoneHashKey" | "viewTokenKey" | "ipHashKey"

const envNames: Record<KeyName, string> = {
  encryptionKey: "INTAKE_ENCRYPTION_KEY",
  phoneHashKey: "INTAKE_PHONE_HASH_KEY",
  viewTokenKey: "INTAKE_VIEW_TOKEN_KEY",
  ipHashKey: "INTAKE_IP_HASH_KEY",
}

/** 키는 base64 로 32바이트다(openssl rand -base64 32). 형식이 틀리면 변수 이름만 알린다 */
function keyOf(name: KeyName): Buffer {
  const key = Buffer.from(getIntakeKeys()[name], "base64")
  if (key.length !== 32) {
    throw new Error(
      `환경변수 ${envNames[name]} 은(는) base64 로 인코딩한 32바이트여야 합니다.`,
    )
  }
  return key
}

// ---------------------------------------------------------------------------
// publicId: 공개 주소용 추측 불가 식별자
// ---------------------------------------------------------------------------

/** 128비트 무작위 값을 base64url 22자로. /intake/new 와 겹치지 않는다(ids.ts) */
export function createPublicId(): PublicId {
  const value = randomBytes(16).toString("base64url")
  if (!isValidPublicId(value)) throw new Error("publicId 생성에 실패했습니다.")
  return value
}

// ---------------------------------------------------------------------------
// 필드 암호화: AES-256-GCM, 값마다 새 IV, 인증 태그를 함께 저장
// 저장 형식: "v1.<iv>.<tag>.<암호문>" (각 부분 base64url)
// ---------------------------------------------------------------------------

const CIPHER = "aes-256-gcm"
const IV_BYTES = 12
const FORMAT_VERSION = "v1"

export function encryptField(plain: string): EncryptedText {
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(CIPHER, keyOf("encryptionKey"), iv)
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()])
  const tag = cipher.getAuthTag()
  return [FORMAT_VERSION, iv, tag, body]
    .map((part) =>
      typeof part === "string" ? part : part.toString("base64url"),
    )
    .join(".") as EncryptedText
}

/** 형식이 틀리거나 변조됐거나 키가 다르면 던진다 */
export function decryptField(stored: EncryptedText): string {
  const [version, iv, tag, body] = stored.split(".")
  if (version !== FORMAT_VERSION || !iv || !tag || body === undefined) {
    throw new Error("암호문 형식이 올바르지 않습니다.")
  }
  const decipher = createDecipheriv(
    CIPHER,
    keyOf("encryptionKey"),
    Buffer.from(iv, "base64url"),
  )
  decipher.setAuthTag(Buffer.from(tag, "base64url"))
  return Buffer.concat([
    decipher.update(Buffer.from(body, "base64url")),
    decipher.final(),
  ]).toString("utf8")
}

// ---------------------------------------------------------------------------
// HMAC: 전화번호 중복 확인, 접속 IP(시도 제한 키). 원문은 저장하지 않는다
// ---------------------------------------------------------------------------

/** 숫자만 남긴다. "010-1234-5678"과 "01012345678"은 같은 번호다 */
export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "")
}

export function hashPhone(phone: string): string {
  return createHmac("sha256", keyOf("phoneHashKey"))
    .update(normalizePhone(phone))
    .digest("base64url")
}

// 관리자 목록의 전화번호 뒷자리·생년월일 찾기(사용자 요청 2026-11-16). 원문은 암호화되어 있어 찾을 수 없으므로
// 글마다 뒷자리 4자리와 주민등록번호 앞 6자리(생년월일)의 HMAC 을 따로 저장해 두고 같은 값끼리 찾는다.
// 키는 전화번호 해시와 같고, 앞에 붙이는 이름("last4:"·"birth:")으로 서로 다른 값이 되게 나눈다.

/** 전체 번호든 뒷자리 4자리든 숫자의 마지막 4자리로 만든다 */
export function hashPhoneLast4(phone: string): string {
  return createHmac("sha256", keyOf("phoneHashKey"))
    .update(`last4:${normalizePhone(phone).slice(-4)}`)
    .digest("base64url")
}

/** 주민등록번호 앞 7자리든 생년월일 6자리든 숫자의 앞 6자리(YYMMDD)로 만든다 */
export function hashBirthDate(residentIdOrBirth: string): string {
  return createHmac("sha256", keyOf("phoneHashKey"))
    .update(`birth:${residentIdOrBirth.replace(/\D/g, "").slice(0, 6)}`)
    .digest("base64url")
}

export function hashIp(ip: string): string {
  return createHmac("sha256", keyOf("ipHashKey")).update(ip).digest("base64url")
}

// ---------------------------------------------------------------------------
// 글 비밀번호: scrypt + 글마다 다른 salt, 비교는 timingSafeEqual
// 저장 형식: "scrypt.<salt>.<해시>" (base64url)
// ---------------------------------------------------------------------------

const SALT_BYTES = 16
const HASH_BYTES = 64

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES)
  const hash = await scryptAsync(password, salt, HASH_BYTES)
  return [
    "scrypt",
    salt.toString("base64url"),
    hash.toString("base64url"),
  ].join(".")
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [scheme, salt, hash] = stored.split(".")
  if (scheme !== "scrypt" || !salt || !hash) return false
  const expected = Buffer.from(hash, "base64url")
  const actual = await scryptAsync(
    password,
    Buffer.from(salt, "base64url"),
    expected.length,
  )
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

// ---------------------------------------------------------------------------
// 열람 토큰 서명: 그 글 하나에만 유효. 지금은 쿠키가 아니라 수정 저장 권한값으로 쓴다(access.ts issueEditGrant)
// ---------------------------------------------------------------------------

/** "<publicId>.<만료 ms>" 에 대한 HMAC 서명 */
export function signViewToken(publicId: PublicId, expiresAt: number): string {
  const payload = `${publicId}.${expiresAt}`
  const signature = createHmac("sha256", keyOf("viewTokenKey"))
    .update(payload)
    .digest("base64url")
  return `${payload}.${signature}`
}

/** 서명이 맞고, 같은 글이고, 만료 전이면 true */
export function verifyViewToken(
  token: string,
  publicId: PublicId,
  now: number,
): boolean {
  const parts = token.split(".")
  if (parts.length !== 3) return false
  const [tokenId, expiresText, signature] = parts
  const expiresAt = Number(expiresText)
  if (tokenId !== publicId || !Number.isFinite(expiresAt) || expiresAt <= now) {
    return false
  }
  const expected = Buffer.from(
    signViewToken(publicId, expiresAt).split(".")[2],
    "base64url",
  )
  const actual = Buffer.from(signature, "base64url")
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
