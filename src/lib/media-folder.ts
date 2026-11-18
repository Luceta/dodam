import type { FacilityZone, StaffMember } from "./content/types"

// 사진(media) 저장 폴더. Supabase Storage bucket 안에서 사진이 어느 화면 것인지 폴더로 알아보게 한다(사용자 요청 2026-11-18).
// - bucket 안 경로는 "<폴더>/<파일 이름>"이다. 관리 화면에서 올린 사진은 저장소 플러그인이 같은 이름이 덮어써지지 않게
//   무작위 아이디 폴더를 한 단계 더 붙인다("<폴더>/<아이디>/<파일 이름>", plugin-cloud-storage resolveSignedURLKey).
// - Supabase Storage 는 한글 경로를 받지 않으므로(media-filename.ts) 폴더 이름은 영문이다. 구역 이름은 코드의 FacilityZone 을 따른다.
// - 관리 화면 업로드(use-media-upload.ts), 기본 내용 넣기(scripts/seed-content.ts), 기존 사진 옮기기(scripts/move-media-to-folders.ts)가 같이 쓴다.
// - 로컬(저장소 설정 없음)은 media/ 한 폴더에 두고 폴더 값은 DB 의 prefix 칸에만 남는다.

const facilityZoneFolders: Record<FacilityZone, string> = {
  reception: "reception", // 접수·대기실
  clinicRoom: "clinic-room", // 진료실
  testingRoom: "testing-room", // 검사실
  therapyRoom: "therapy-room", // 치료실
  counselingRoom: "counseling-room", // 상담실
}

export const mediaFolders = {
  doctors: "doctors",
  counselors: "counselors",
  programs: "programs",
  books: "books",
  banners: "banners",
} as const

/** 내부시설 구역의 폴더. 예: 진료실 → "facilities/clinic-room" */
export function facilityFolder(zone: FacilityZone): string {
  return `facilities/${facilityZoneFolders[zone]}`
}

/** 의료진·상담진 사진 폴더 */
export function staffFolder(kind: StaffMember["kind"]): string {
  return kind === "doctor" ? mediaFolders.doctors : mediaFolders.counselors
}
