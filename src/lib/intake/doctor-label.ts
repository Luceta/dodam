import type { StaffMember } from "../content/types"

// 희망 의사 표시 이름. 진료실 번호로 의료진 데이터에서 찾는다(PRD 11-1: 의료진 데이터에서 생성).
// 공개 글쓰기·글 보기와 1차 어드민 목록·상세가 같이 쓴다.
// 예: "1진료실 임미정 원장님". 값이 없거나 찾지 못하면 "상관없음"
export function doctorLabel(
  doctors: readonly StaffMember[],
  roomNumber: number | undefined,
): string {
  const doctor = doctors.find((item) => item.roomNumber === roomNumber)
  if (roomNumber === undefined || !doctor) return "상관없음"
  return `${doctor.roomNumber}진료실 ${doctor.name} ${doctor.title}님`
}
