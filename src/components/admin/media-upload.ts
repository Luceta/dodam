import type { StaticImage } from "@/lib/content/types"
import { safeMediaFilename } from "@/lib/media-filename"

// 사진(media) 올리기(Task 024-2). 내부시설 "사진 추가"가 쓰고, 의료진·상담진 "사진 바꾸기"(Task 024-3)가 다시 쓴다.
// 화면에서는 use-media-upload.ts 의 useMediaUpload() 로 부른다. 이 파일은 React·Payload UI 를 불러오지 않아 단위 테스트로 확인한다.
// - 사진 파일은 Server Action 으로 보내지 않는다. 브라우저가 Payload REST(POST /api/media)로 올리고(로그인 쿠키로 인증),
//   돌려받은 media id 를 저장 Server Action 에 넘긴다(content-actions.ts).
// - 사진 저장소(Supabase Storage bucket) 설정이 있는 환경(clientUploads, payload.config.ts)에서는 Payload 관리자 화면이 쓰는 방식을 그대로 따른다:
//   플러그인이 등록한 업로드 핸들러가 서버에서 받은 업로드 허가 주소로 파일을 bucket 에 바로 올리고(서버 경유 4.5MB 한도 회피),
//   /api/media 에는 파일 대신 { clientUploadContext, collectionSlug, filename, mimeType, size } JSON 을 file 칸에 보낸다.
//   (@payloadcms/ui forms/Form 의 createFormData, payload utilities/addDataAndFileToRequest 와 같은 꼴)
// - 설정이 없으면(로컬) 핸들러가 등록되지 않으므로 파일을 FormData 로 바로 보낸다. Payload 가 로컬 디스크 media/ 에 둔다.
// - 오류는 직원이 읽는 한국어 문구로 바꿔 돌려준다(던지지 않는다). 서버 원문(영어)은 화면에 보이지 않는다.

/** 올릴 수 있는 사진 형식. Media 컬렉션 upload.mimeTypes(src/collections/Media.ts)와 같아야 한다(테스트가 확인) */
export const mediaMimeTypes = ["image/jpeg", "image/png", "image/webp"] as const

/** 파일 고르기 칸의 accept 값 */
export const mediaAccept = mediaMimeTypes.join(",")

export const mediaUploadMessages = {
  noFile: "사진을 골라 주세요.",
  badType: "JPG·PNG·WebP 사진만 올릴 수 있습니다.",
  noAlt: "사진 설명 글을 입력해 주세요.",
  tooLarge: "사진 파일이 너무 큽니다. 더 작은 사진을 골라 주세요.",
  denied: "사진을 올릴 권한이 없습니다. 다시 로그인해 주세요.",
  failed: "사진을 올리지 못했습니다. 잠시 후 다시 시도해 주세요.",
} as const

/** 오류가 어느 입력 칸 것인지. 없으면 창 전체 오류로 보여 준다 */
export type MediaUploadField = "file" | "alt"

export type UploadedMedia = {
  /** media 문서 id. 저장 Server Action 에 이 값을 넘긴다 */
  id: number
  /** 화면에 바로 그릴 사진(src 는 media.url: 로컬이면 /api/media/file/<이름>, 저장소면 공개 bucket https 주소) */
  image: StaticImage
}

export type MediaUploadResult =
  | { ok: true; media: UploadedMedia }
  | { ok: false; message: string; field?: MediaUploadField }

/** Payload 업로드 핸들러(@payloadcms/ui useUploadHandlers 의 getUploadHandler 가 주는 함수)와 같은 꼴 */
export type ClientUploadHandler = (args: {
  docPrefix?: string
  file: File
  updateFilename: (filename: string) => void
}) => Promise<unknown>

/** 고른 파일이 올릴 수 있는 형식인지. 문제가 있으면 문구 */
export function checkMediaFile(
  file: { type: string } | null | undefined,
): string | null {
  if (!file) return mediaUploadMessages.noFile
  if (!(mediaMimeTypes as readonly string[]).includes(file.type))
    return mediaUploadMessages.badType
  return null
}

/** 사진 설명 글. 서버는 공백만 있는 값도 받으므로 여기서 앞뒤 공백을 지우고 본다 */
export function checkMediaAlt(alt: string): string | null {
  return alt.trim() ? null : mediaUploadMessages.noAlt
}

type PayloadErrorBody = {
  errors?: {
    message?: unknown
    data?: { errors?: { path?: unknown; message?: unknown }[] }
  }[]
}

/**
 * Payload REST 오류 응답을 화면 문구로 바꾼다. 실제 응답(로컬에서 확인):
 * - 형식 거부 400: errors[0].data.errors[{ path: "file", message: "Invalid MIME type: image/gif." }]
 * - 설명 글 누락 400: errors[0].data.errors[{ path: "alt", message: "This field is required." }]
 * - 권한 없음 403(비로그인도 403): "You are not allowed to perform this action."
 */
export function mediaUploadError(
  status: number,
  body: unknown,
): { message: string; field?: MediaUploadField } {
  if (status === 401 || status === 403)
    return { message: mediaUploadMessages.denied }
  if (status === 413)
    return { message: mediaUploadMessages.tooLarge, field: "file" }
  const fieldErrors = ((body as PayloadErrorBody | null)?.errors ?? []).flatMap(
    (error) => error?.data?.errors ?? [],
  )
  for (const { path, message } of fieldErrors) {
    if (path === "alt")
      return { message: mediaUploadMessages.noAlt, field: "alt" }
    if (path === "file" && /mime/i.test(String(message)))
      return { message: mediaUploadMessages.badType, field: "file" }
  }
  return { message: mediaUploadMessages.failed }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

/**
 * 사진 한 장을 media 문서로 올린다. 형식·설명 글은 보내기 전에 한 번 더 본다(서버도 다시 본다).
 * clientUploadHandler 가 있으면(저장소 설정 환경) 파일은 bucket 으로 바로 가고, /api/media 에는 업로드 정보만 간다.
 * folder 를 주면 bucket 의 그 폴더에 둔다(src/lib/media-folder.ts). 바로 올릴 때는 핸들러의 docPrefix 로,
 * 서버로 보낼 때는 문서의 prefix 로 넘긴다(payload uploads/sanitizeUploadData getUploadDestination)
 */
export async function uploadMedia({
  file,
  alt,
  folder,
  apiUrl = "/api",
  clientUploadHandler,
  fetchImpl = fetch,
}: {
  file: File
  alt: string
  /** bucket 안 폴더. 예: "facilities/clinic-room" */
  folder?: string
  /** Payload REST 주소(serverURL + routes.api). 기본 /api */
  apiUrl?: string
  clientUploadHandler?: ClientUploadHandler | null
  fetchImpl?: typeof fetch
}): Promise<MediaUploadResult> {
  const fileProblem = checkMediaFile(file)
  if (fileProblem) return { ok: false, message: fileProblem, field: "file" }
  const altProblem = checkMediaAlt(alt)
  if (altProblem) return { ok: false, message: altProblem, field: "alt" }

  // 저장 이름을 영문·숫자로 바꿔 보낸다. Supabase Storage 는 한글 이름을 받지 않고, 브라우저가 bucket 으로
  // 바로 올릴 때는 서버 훅(Media.ts)이 끼어들 틈이 없다(src/lib/media-filename.ts)
  const upload = new File([file], safeMediaFilename(file.name), {
    type: file.type,
  })
  const form = new FormData()
  form.append(
    "_payload",
    JSON.stringify(
      folder ? { alt: alt.trim(), prefix: folder } : { alt: alt.trim() },
    ),
  )
  try {
    if (clientUploadHandler) {
      // 서버가 정리한 파일 이름(허가 주소를 만들 때 바뀔 수 있다)을 그대로 Payload 에 알린다
      let filename = upload.name
      const clientUploadContext = await clientUploadHandler({
        docPrefix: folder,
        file: upload,
        updateFilename: (value) => {
          filename = value
        },
      })
      form.append(
        "file",
        JSON.stringify({
          clientUploadContext,
          collectionSlug: "media",
          filename,
          mimeType: file.type,
          size: file.size,
        }),
      )
    } else {
      form.append("file", upload)
    }
  } catch {
    // 핸들러는 상태 코드 없이 던진다(권한·형식 거부 모두 같은 오류). 형식은 위에서 이미 걸렀다
    return { ok: false, message: mediaUploadMessages.failed }
  }

  let response: Response
  try {
    response = await fetchImpl(`${apiUrl}/media`, {
      method: "POST",
      body: form,
      credentials: "include",
    })
  } catch {
    return { ok: false, message: mediaUploadMessages.failed }
  }
  const body = await readJson(response)
  if (!response.ok)
    return { ok: false, ...mediaUploadError(response.status, body) }
  const doc = (body as { doc?: { id?: unknown; url?: unknown; alt?: unknown } })
    ?.doc
  if (typeof doc?.id !== "number" || typeof doc.url !== "string")
    return { ok: false, message: mediaUploadMessages.failed }
  return {
    ok: true,
    media: {
      id: doc.id,
      image: {
        src: doc.url,
        alt: typeof doc.alt === "string" ? doc.alt : alt.trim(),
      },
    },
  }
}
