import type { StaffMember } from "../content/types"

// 희망 의사 표시 이름. 진료실 번호로 의료진 데이터에서 찾는다(PRD 11-1: 의료진 데이터에서 생성).
// 공개 글쓰기·글 보기와 1차 어드민 목록·상세가 같이 쓴다.
// 예: "1진료실 임미정 원장님". 값이 없으면 "상관없음".
// 접수 글은 진료실 번호만 저장하므로, 그 진료실 원장이 관리 화면에서 지워졌으면 번호만 보인다(예: "2진료실").
// "상관없음"으로 보이면 원래 원장을 골랐던 글이 아무나 괜찮은 글로 잘못 읽힌다
export function doctorLabel(
  doctors: readonly StaffMember[],
  roomNumber: number | undefined,
): string {
  const { room, name } = doctorLabelParts(doctors, roomNumber)
  return room ? `${room} ${name}` : name
}

// 희망 의사 표시 이름을 진료실 줄과 이름 줄로 나눈다.
// 글쓰기 폼은 폭이 좁으면 "님"만 다음 줄로 떨어져서, 두 줄로 그리려고 따로 돌려준다.
// 예: { room: "1진료실", name: "임미정 원장님" }. 상관없음·지워진 원장은 room 없이 한 줄(name)만.
// 두 부분을 띄어 쓰고 이으면 doctorLabel 과 같다
export function doctorLabelParts(
  doctors: readonly StaffMember[],
  roomNumber: number | undefined,
): { room?: string; name: string } {
  if (roomNumber === undefined) return { name: "상관없음" }
  const doctor = doctors.find((item) => item.roomNumber === roomNumber)
  if (!doctor) return { name: `${roomNumber}진료실` }
  return {
    room: `${doctor.roomNumber}진료실`,
    name: `${doctor.name} ${doctor.title}님`,
  }
}
