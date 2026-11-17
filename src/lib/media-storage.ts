// 사진(media) 저장소 설정. Supabase Storage bucket 에 S3 호환 방식으로 올린다(사용자 결정 2026-11-17, Vercel Blob 대신).
// next.config.ts 와 payload.config.ts 가 함께 쓰므로 Payload·Next 를 import 하지 않는 순수 함수로 둔다(단위 테스트로 확인).
// - 여섯 값을 모두 넣거나 모두 비운다. 모두 비면 저장소 플러그인이 꺼지고 media 는 로컬 디스크(media/)에 저장된다(로컬 개발).
// - 일부만 있으면 설정 실수라 던진다. 운영에서 조용히 로컬 디스크로 떨어지면 Vercel 은 파일을 남기지 않아 사진이 사라진다.
// - 오류 메시지에는 값을 넣지 않고 변수 이름만 넣는다(env.ts 와 같은 규칙).

export const mediaStorageEnvNames = [
  "S3_ENDPOINT",
  "S3_REGION",
  "S3_BUCKET",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
  "MEDIA_PUBLIC_URL",
] as const

type MediaStorageEnvName = (typeof mediaStorageEnvNames)[number]

export type MediaStorageConfig = {
  /** S3 접속 주소. Supabase: https://<프로젝트 ref>.storage.supabase.co/storage/v1/s3 */
  endpoint: string
  /** Supabase 프로젝트 지역(예: ap-northeast-2). Storage 설정의 S3 Connection 에 나온다 */
  region: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  /** 공개 bucket 의 파일 주소 앞부분(끝의 / 없음). Supabase: https://<ref>.supabase.co/storage/v1/object/public/<bucket> */
  publicUrl: string
}

/** 환경변수에서 저장소 설정을 읽는다. 모두 비었으면 undefined(로컬 디스크) */
export function readMediaStorage(
  env: Readonly<Record<string, string | undefined>>,
): MediaStorageConfig | undefined {
  const values = mediaStorageEnvNames.map((name) => [
    name,
    env[name]?.trim() ?? "",
  ])
  const missing = values.filter(([, value]) => !value).map(([name]) => name)
  if (missing.length === mediaStorageEnvNames.length) return undefined
  if (missing.length > 0) {
    throw new Error(
      `사진 저장소 환경변수 ${missing.join(", ")} 이(가) 비어 있습니다. 여섯 값을 모두 넣거나 모두 비워 주세요(.env.example).`,
    )
  }
  const value = Object.fromEntries(values) as Record<
    MediaStorageEnvName,
    string
  >
  return {
    endpoint: value.S3_ENDPOINT,
    region: value.S3_REGION,
    bucket: value.S3_BUCKET,
    accessKeyId: value.S3_ACCESS_KEY_ID,
    secretAccessKey: value.S3_SECRET_ACCESS_KEY,
    publicUrl: publicBaseUrl(value.MEDIA_PUBLIC_URL),
  }
}

/** 공개 주소 앞부분. http(s) 주소만 받고 끝의 / 는 지운다 */
function publicBaseUrl(raw: string): string {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error("MEDIA_PUBLIC_URL 이 주소 형식이 아닙니다.")
  }
  if (url.protocol !== "https:" && url.protocol !== "http:")
    throw new Error("MEDIA_PUBLIC_URL 은 http(s) 주소여야 합니다.")
  if (url.search || url.hash)
    throw new Error("MEDIA_PUBLIC_URL 에 ? 나 # 를 넣지 않습니다.")
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`
}

/**
 * 파일 하나의 공개 주소. 저장 키는 @payloadcms/storage-s3 의 generateURL 과 같게 만든다:
 * prefix 가 있으면 "prefix/파일이름", 파일 이름만 encodeURIComponent 로 감싼다(prefix 의 / 는 폴더 구분이라 그대로 둔다)
 */
export function mediaFileUrl(
  publicUrl: string,
  filename: string,
  prefix?: string | null,
): string {
  const folder = (prefix ?? "").replace(/^\/+|\/+$/g, "")
  const name = encodeURIComponent(filename)
  return `${publicUrl}/${folder ? `${folder}/${name}` : name}`
}

/** next/image 가 이 저장소의 사진만 받게 하는 remotePatterns 항목. 쿼리 문자열과 다른 포트는 막는다 */
export function mediaRemotePattern(publicUrl: string) {
  const url = new URL(publicUrl)
  return {
    protocol: url.protocol.replace(":", "") as "http" | "https",
    hostname: url.hostname,
    port: url.port,
    pathname: `${url.pathname.replace(/\/+$/, "")}/**`,
    search: "",
  }
}
