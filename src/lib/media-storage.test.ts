import { describe, expect, it } from "vitest"

import {
  mediaFileUrl,
  mediaRemotePattern,
  mediaStorageEnvNames,
  readMediaStorage,
} from "./media-storage"

const full = {
  S3_ENDPOINT: "https://abcd.storage.supabase.co/storage/v1/s3",
  S3_REGION: "ap-northeast-2",
  S3_BUCKET: "media",
  S3_ACCESS_KEY_ID: "key-id",
  S3_SECRET_ACCESS_KEY: "secret-value",
  MEDIA_PUBLIC_URL: "https://abcd.supabase.co/storage/v1/object/public/media/",
}

describe("readMediaStorage", () => {
  it("모두 비었으면 undefined(로컬 디스크)", () => {
    expect(readMediaStorage({})).toBeUndefined()
    expect(readMediaStorage({ S3_BUCKET: "  " })).toBeUndefined()
  })

  it("모두 있으면 설정을 돌려주고 공개 주소 끝의 / 를 지운다", () => {
    expect(readMediaStorage(full)).toEqual({
      endpoint: full.S3_ENDPOINT,
      region: "ap-northeast-2",
      bucket: "media",
      accessKeyId: "key-id",
      secretAccessKey: "secret-value",
      publicUrl: "https://abcd.supabase.co/storage/v1/object/public/media",
    })
  })

  it("일부만 있으면 빠진 이름만 담아 던진다(값은 담지 않는다)", () => {
    const partial = { ...full, S3_SECRET_ACCESS_KEY: "", MEDIA_PUBLIC_URL: "" }
    expect(() => readMediaStorage(partial)).toThrow(
      /S3_SECRET_ACCESS_KEY, MEDIA_PUBLIC_URL/,
    )
    expect(() => readMediaStorage(partial)).not.toThrow(/key-id/)
  })

  it("공개 주소가 http(s) 주소가 아니면 던진다", () => {
    expect(() =>
      readMediaStorage({ ...full, MEDIA_PUBLIC_URL: "not a url" }),
    ).toThrow(/주소 형식/)
    expect(() =>
      readMediaStorage({ ...full, MEDIA_PUBLIC_URL: "ftp://abcd/media" }),
    ).toThrow(/http\(s\)/)
    expect(() =>
      readMediaStorage({
        ...full,
        MEDIA_PUBLIC_URL: `${full.MEDIA_PUBLIC_URL}?x=1`,
      }),
    ).toThrow(/\?/)
  })

  it("이름 목록은 여섯 개다(.env.example·문서와 같아야 한다)", () => {
    expect(mediaStorageEnvNames).toHaveLength(6)
  })
})

describe("mediaFileUrl", () => {
  const base = "https://abcd.supabase.co/storage/v1/object/public/media"

  it("prefix 가 없으면 파일 이름만 붙인다", () => {
    expect(mediaFileUrl(base, "doctor.webp")).toBe(`${base}/doctor.webp`)
  })

  it("prefix 는 폴더로 두고 파일 이름만 인코딩한다(storage-s3 generateURL 과 같은 키)", () => {
    expect(mediaFileUrl(base, "원장 사진 1.webp", "/a1b2/")).toBe(
      `${base}/a1b2/${encodeURIComponent("원장 사진 1.webp")}`,
    )
  })
})

describe("mediaRemotePattern", () => {
  it("공개 주소의 호스트·경로만 허용한다", () => {
    expect(
      mediaRemotePattern(
        "https://abcd.supabase.co/storage/v1/object/public/media",
      ),
    ).toEqual({
      protocol: "https",
      hostname: "abcd.supabase.co",
      port: "",
      pathname: "/storage/v1/object/public/media/**",
      search: "",
    })
  })

  it("포트가 있는 로컬 주소도 그대로 옮긴다", () => {
    expect(mediaRemotePattern("http://127.0.0.1:9000/media")).toMatchObject({
      protocol: "http",
      hostname: "127.0.0.1",
      port: "9000",
      pathname: "/media/**",
    })
  })
})
