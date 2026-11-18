import { useConfig, useUploadHandlers } from "@payloadcms/ui"
import { useCallback } from "react"

import { uploadMedia, type MediaUploadResult } from "./media-upload"

// 화면에서 사진을 올리는 훅(Task 024-2). 내부시설 사진 추가와 의료진·상담진 사진 바꾸기(Task 024-3)가 같이 쓴다.
// 사용법: const upload = useMediaUpload(); const result = await upload(file, alt, folder)
//   folder 는 bucket 안 폴더(src/lib/media-folder.ts). 예: facilityFolder("clinicRoom")
//   → { ok: true, media: { id, image } } | { ok: false, message, field? }  (자세한 규칙은 media-upload.ts)
// Payload 관리자 화면(/admin/...) 안의 클라이언트 컴포넌트에서만 쓴다. Payload 가 그 화면에 깔아 둔 Provider 를 읽는다:
// - useUploadHandlers: 저장소 설정이 있으면 storage-s3 플러그인이 media 업로드 핸들러를 여기에 등록한다
//   (plugin-cloud-storage initClientUploads → admin providers). 설정이 없으면 핸들러가 없어 파일을 바로 보낸다.
// - useConfig: REST 주소(serverURL + routes.api)
// '@payloadcms/ui' 진입점에서 불러와야 Payload 관리자와 같은 Provider(Context)를 읽는다(하위 경로는 다른 사본이다).
function useMediaUpload(): (
  file: File,
  alt: string,
  folder?: string,
) => Promise<MediaUploadResult> {
  const { getUploadHandler } = useUploadHandlers()
  const {
    config: { serverURL, routes },
  } = useConfig()
  return useCallback(
    (file: File, alt: string, folder?: string) =>
      uploadMedia({
        file,
        alt,
        folder,
        apiUrl: `${serverURL ?? ""}${routes.api}`,
        clientUploadHandler: getUploadHandler({ collectionSlug: "media" }),
      }),
    [getUploadHandler, routes.api, serverURL],
  )
}

export { useMediaUpload }
