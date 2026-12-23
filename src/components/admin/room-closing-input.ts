import type { StaffMember } from "@/lib/content/types"

import { isDocId } from "./content-input"

// 관리자 초진접수 화면의 "진료실별 접수 마감" 입력 검사(사용자 결정 2026-12-22). 순수 함수만 둔다.
// 화면(미리 검사)과 저장 Server Action(room-closing-actions.ts, 다시 검사)이 같은 함수를 쓴다.

/** 마감 안내 문구 최대 글자 수(잠정). 초진 글쓰기 특이 사항(MEMO_MAX_LENGTH)과 같은 길이로 둔다 */
export const ROOM_NOTICE_MAX = 500

/** 화면에 그리는 진료실 한 줄(진료실 번호가 있는 원장만, 진료실 번호 순) */
export type AdminRoomClosing = {
  /** staff-members 문서 id */
  id: number
  roomNumber: number
  /** 예: "임미정 원장" */
  doctorName: string
  closed: boolean
  /** 저장된 마감 안내 문구. 없으면 "" */
  notice: string
}

/** 의료진 데이터에서 상자 줄을 만든다. 진료실 번호가 없는 원장은 환자 글쓰기 선택지에도 없어 뺀다 */
export function toAdminRoomClosings(
  doctors: readonly StaffMember[],
): AdminRoomClosing[] {
  return doctors
    .flatMap((doctor) =>
      doctor.kind === "doctor" && doctor.roomNumber !== undefined
        ? [
            {
              id: doctor.id,
              roomNumber: doctor.roomNumber,
              doctorName: `${doctor.name} ${doctor.title}`,
              closed: doctor.intakeClosed === true,
              notice: doctor.intakeClosedNotice ?? "",
            },
          ]
        : [],
    )
    .sort((a, b) => a.roomNumber - b.roomNumber)
}

const INVALID = "입력값을 확인해 주세요."

export function parseRoomClosedInput(
  input: unknown,
):
  | { ok: true; value: { id: number; closed: boolean } }
  | { ok: false; message: string } {
  const raw =
    input != null && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {}
  if (!isDocId(raw.id) || typeof raw.closed !== "boolean") {
    return { ok: false, message: INVALID }
  }
  return { ok: true, value: { id: raw.id, closed: raw.closed } }
}

export function parseRoomNoticeInput(
  input: unknown,
):
  | { ok: true; value: { id: number; notice: string } }
  | { ok: false; message: string } {
  const raw =
    input != null && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {}
  if (!isDocId(raw.id)) return { ok: false, message: INVALID }
  if (raw.notice != null && typeof raw.notice !== "string") {
    return { ok: false, message: INVALID }
  }
  // 줄바꿈은 그대로 두고(안내창이 whitespace-pre-line 로 보인다) 앞뒤 공백만 지운다. 비워도 된다(기본 한 줄이 보인다)
  const notice =
    typeof raw.notice === "string"
      ? raw.notice.replace(/\r\n?/g, "\n").trim()
      : ""
  if (notice.length > ROOM_NOTICE_MAX) {
    return {
      ok: false,
      message: `마감 안내 문구는 ${ROOM_NOTICE_MAX}자까지 쓸 수 있습니다.`,
    }
  }
  return { ok: true, value: { id: raw.id, notice } }
}
