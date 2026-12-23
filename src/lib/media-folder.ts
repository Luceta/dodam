import type { StaffMember } from "./content/types"

// 사진(media) 저장 폴더. Supabase Storage bucket 안에서 사진이 어느 화면 것인지 폴더로 알아보게 한다(사용자 요청 2026-11-18).
// - bucket 안 경로는 "<폴더>/<파일 이름>"이다. 관리 화면에서 올린 사진은 저장소 플러그인이 같은 이름이 덮어써지지 않게
//   무작위 아이디 폴더를 한 단계 더 붙인다("<폴더>/<아이디>/<파일 이름>", plugin-cloud-storage resolveSignedURLKey).
// - Supabase Storage 는 한글 경로를 받지 않으므로(media-filename.ts) 폴더 이름은 영문이다.
// - 내부시설 사진은 시설 이름과 상관없이 "facilities" 한 폴더에 둔다. 시설 이름은 관리자가 한글로 자유롭게 정하고 바꾸므로
//   폴더로 나누지 않는다(사용자 승인 2026-12-23). 전에 구역 폴더(예: facilities/clinic-room)에 올린 사진은 그 자리에 그대로 둔다.
// - 관리 화면 업로드(use-media-upload.ts), 기본 내용 넣기(scripts/seed-content.ts), 기존 사진 옮기기(scripts/move-media-to-folders.ts)가 같이 쓴다.
// - 로컬(저장소 설정 없음)은 media/ 한 폴더에 두고 폴더 값은 DB 의 prefix 칸에만 남는다.

export const mediaFolders = {
  facilities: "facilities",
  doctors: "doctors",
  counselors: "counselors",
  programs: "programs",
  books: "books",
  banners: "banners",
} as const

/** 의료진·상담진 사진 폴더 */
export function staffFolder(kind: StaffMember["kind"]): string {
  return kind === "doctor" ? mediaFolders.doctors : mediaFolders.counselors
}
