// 사진 올리기(media-upload.ts): 로컬(파일 직접)·Blob(클라이언트 업로드) 두 경로와 오류 문구
import { describe, expect, it, vi } from "vitest"

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))

import { Media } from "@/collections/Media"

import {
  mediaMimeTypes,
  mediaUploadError,
  mediaUploadMessages,
  uploadMedia,
} from "./media-upload"

const jpg = () =>
  new File([new Uint8Array([1, 2, 3])], "a.jpg", { type: "image/jpeg" })

const created = (id = 7) =>
  new Response(
    JSON.stringify({
      doc: { id, url: "/api/media/file/a.jpg", alt: "대기실" },
    }),
    { status: 201, headers: { "content-type": "application/json" } },
  )

function sentForm(fetchImpl: ReturnType<typeof vi.fn>): FormData {
  return (fetchImpl.mock.calls[0][1] as RequestInit).body as FormData
}

describe("mediaMimeTypes", () => {
  it("Media 컬렉션 upload.mimeTypes 와 같다", () => {
    const upload = Media.upload as { mimeTypes?: string[] }
    expect([...mediaMimeTypes]).toEqual(upload.mimeTypes)
  })
})

describe("uploadMedia", () => {
  it("핸들러가 없으면(로컬) 파일과 설명 글을 FormData 로 /api/media 에 보낸다", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(created())
    const result = await uploadMedia({
      file: jpg(),
      alt: " 대기실 ",
      fetchImpl,
    })
    expect(result).toEqual({
      ok: true,
      media: { id: 7, image: { src: "/api/media/file/a.jpg", alt: "대기실" } },
    })
    expect(fetchImpl.mock.calls[0][0]).toBe("/api/media")
    expect((fetchImpl.mock.calls[0][1] as RequestInit).credentials).toBe(
      "include",
    )
    const form = sentForm(fetchImpl)
    expect(form.get("file")).toBeInstanceOf(File)
    expect(JSON.parse(String(form.get("_payload")))).toEqual({ alt: "대기실" })
  })

  it("핸들러가 있으면(Blob) 파일은 핸들러로, /api/media 에는 업로드 정보 JSON 만 보낸다", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(created())
    const handler = vi.fn(
      async ({ updateFilename }: { updateFilename: (n: string) => void }) => {
        updateFilename("a-1.jpg")
        return { prefix: "", signedReceipt: "r" }
      },
    )
    const result = await uploadMedia({
      file: jpg(),
      alt: "대기실",
      fetchImpl,
      clientUploadHandler: handler,
    })
    expect(result.ok).toBe(true)
    expect(handler).toHaveBeenCalledOnce()
    expect(JSON.parse(String(sentForm(fetchImpl).get("file")))).toEqual({
      clientUploadContext: { prefix: "", signedReceipt: "r" },
      collectionSlug: "media",
      filename: "a-1.jpg",
      mimeType: "image/jpeg",
      size: 3,
    })
  })

  it("한글 파일 이름은 두 경로 모두 영문·숫자 이름으로 보낸다(Supabase Storage 는 한글 키를 거절)", async () => {
    const korean = () =>
      new File([new Uint8Array([1, 2, 3])], "원장님 사진.jpg", {
        type: "image/jpeg",
      })
    const safe = /^[A-Za-z0-9._-]+\.jpg$/

    const local = vi.fn().mockResolvedValue(created())
    await uploadMedia({ file: korean(), alt: "원장님", fetchImpl: local })
    expect((sentForm(local).get("file") as File).name).toMatch(safe)

    const bucket = vi.fn().mockResolvedValue(created())
    const handler = vi.fn<(args: { file: File }) => Promise<unknown>>(
      async () => ({ prefix: "" }),
    )
    await uploadMedia({
      file: korean(),
      alt: "원장님",
      fetchImpl: bucket,
      clientUploadHandler: handler,
    })
    expect(handler.mock.calls[0][0].file.name).toMatch(safe)
    expect(JSON.parse(String(sentForm(bucket).get("file"))).filename).toMatch(
      safe,
    )
  })

  it("폴더를 주면 bucket 바로 올리기는 docPrefix 로, 서버로 보내기는 문서 prefix 로 넘긴다", async () => {
    const local = vi.fn().mockResolvedValue(created())
    await uploadMedia({
      file: jpg(),
      alt: "진료실",
      folder: "facilities/clinic-room",
      fetchImpl: local,
    })
    expect(JSON.parse(String(sentForm(local).get("_payload")))).toEqual({
      alt: "진료실",
      prefix: "facilities/clinic-room",
    })

    const bucket = vi.fn().mockResolvedValue(created())
    const handler = vi.fn<
      (args: { docPrefix?: string; file: File }) => Promise<unknown>
    >(async () => ({ prefix: "facilities/clinic-room" }))
    await uploadMedia({
      file: jpg(),
      alt: "진료실",
      folder: "facilities/clinic-room",
      fetchImpl: bucket,
      clientUploadHandler: handler,
    })
    expect(handler.mock.calls[0][0].docPrefix).toBe("facilities/clinic-room")
  })

  it("폴더가 없으면 prefix 를 보내지 않는다(예전과 같다)", async () => {
    const local = vi.fn().mockResolvedValue(created())
    await uploadMedia({ file: jpg(), alt: "a", fetchImpl: local })
    expect(JSON.parse(String(sentForm(local).get("_payload")))).toEqual({
      alt: "a",
    })
  })

  it("형식·설명 글이 틀리면 보내지 않는다", async () => {
    const fetchImpl = vi.fn()
    const gif = new File([new Uint8Array([1])], "a.gif", { type: "image/gif" })
    expect(await uploadMedia({ file: gif, alt: "a", fetchImpl })).toEqual({
      ok: false,
      message: mediaUploadMessages.badType,
      field: "file",
    })
    expect(await uploadMedia({ file: jpg(), alt: "  ", fetchImpl })).toEqual({
      ok: false,
      message: mediaUploadMessages.noAlt,
      field: "alt",
    })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it("네트워크 실패·핸들러 실패는 일반 문구", async () => {
    const failing = vi.fn().mockRejectedValue(new TypeError("fetch failed"))
    expect(
      await uploadMedia({ file: jpg(), alt: "a", fetchImpl: failing }),
    ).toEqual({
      ok: false,
      message: mediaUploadMessages.failed,
    })
    const handler = vi.fn().mockRejectedValue(new Error("Failed to initialize"))
    expect(
      await uploadMedia({
        file: jpg(),
        alt: "a",
        fetchImpl: vi.fn(),
        clientUploadHandler: handler,
      }),
    ).toEqual({ ok: false, message: mediaUploadMessages.failed })
  })
})

describe("mediaUploadError", () => {
  // 로컬 Payload 3.92 실제 응답
  it("형식 거부", () => {
    const body = {
      errors: [
        {
          name: "ValidationError",
          data: {
            errors: [
              { message: "Invalid MIME type: image/gif.", path: "file" },
            ],
          },
          message: "The following field is invalid: file",
        },
      ],
    }
    expect(mediaUploadError(400, body)).toEqual({
      message: mediaUploadMessages.badType,
      field: "file",
    })
  })

  it("설명 글 누락", () => {
    const body = {
      errors: [
        {
          name: "ValidationError",
          data: {
            collection: "media",
            errors: [
              {
                label: "사진 설명 글",
                message: "This field is required.",
                path: "alt",
              },
            ],
          },
        },
      ],
    }
    expect(mediaUploadError(400, body)).toEqual({
      message: mediaUploadMessages.noAlt,
      field: "alt",
    })
  })

  it("권한 없음·너무 큼·그 밖", () => {
    const denied = {
      errors: [{ message: "You are not allowed to perform this action." }],
    }
    expect(mediaUploadError(403, denied)).toEqual({
      message: mediaUploadMessages.denied,
    })
    expect(mediaUploadError(401, null)).toEqual({
      message: mediaUploadMessages.denied,
    })
    expect(mediaUploadError(413, null)).toEqual({
      message: mediaUploadMessages.tooLarge,
      field: "file",
    })
    expect(mediaUploadError(500, "html")).toEqual({
      message: mediaUploadMessages.failed,
    })
  })
})
