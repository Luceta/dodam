import type { StaffMember } from "../content/types"

// 진료실별 초진 접수 마감(사용자 결정 2026-12-22). 원장 문서의 "접수 마감"·"마감 안내 문구"(staff-members)를 쓴다.
// 환자 글쓰기 폼(선택지 막기·안내창), 새 글 저장 검증(validate.ts), 관리자 초진접수 화면이 같이 쓴다. 순수 함수만 둔다.
// 전체 접수 마감(intake-settings.isOpen)이 우선이다: 전체 마감이면 글쓰기 자체가 막혀 여기까지 오지 않는다.

/** 마감된 진료실 번호들 */
export function closedRoomNumbers(
  doctors: readonly StaffMember[],
): readonly number[] {
  return doctors.flatMap((doctor) =>
    doctor.intakeClosed && doctor.roomNumber !== undefined
      ? [doctor.roomNumber]
      : [],
  )
}

/** 문구를 비웠을 때 안내창에 보일 한 줄(사용자 결정 2026-12-22, A안) */
export function defaultRoomClosedNotice(roomNumber: number): string {
  return `${roomNumber}진료실 접수가 마감되었습니다.`
}

/** 마감 안내창 문구: 관리자가 쓴 문구, 없으면 기본 한 줄 */
export function roomClosedNotice(
  doctor: Pick<StaffMember, "roomNumber" | "intakeClosedNotice">,
): string {
  const notice = doctor.intakeClosedNotice?.trim()
  if (notice) return notice
  return doctor.roomNumber === undefined
    ? "접수가 마감되었습니다."
    : defaultRoomClosedNotice(doctor.roomNumber)
}
