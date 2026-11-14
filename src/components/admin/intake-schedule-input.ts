import type { IsoDateTime } from "@/lib/content/types"
import { kstLocalToIso } from "@/lib/kst"

// 관리자 초진접수 화면의 "다음 초진 접수" 고치기 입력 검증(사용자 결정 2026-11-14: 2개월마다 바뀌어 직원이 직접 고친다).
// 서버(actions.ts saveIntakeSchedule)와 화면이 같은 규칙을 쓴다. DB 를 보지 않는 순수 함수라 단위 테스트로 확인한다.
// - 다음 접수 일시: 입력 칸(datetime-local)의 한국 시각 "YYYY-MM-DDTHH:mm". 비우면 정하지 않은 것(null)이다.
//   지난 일시는 받지 않는다(저장해도 홈페이지에 보이지 않아 헷갈린다). 현재 시각은 부르는 쪽이 넘긴다.
// - 마감 안내문: 앞뒤 공백을 지운다. 비우면 홈페이지는 기본 문장을 보인다(payload-source.ts toIntakeCopy).

export type IntakeScheduleField = "nextOpenAt" | "closedNotice"

export type IntakeScheduleInput = {
  nextOpenAt: IsoDateTime | null
  closedNotice: string
}

export type ParsedIntakeSchedule =
  | { ok: true; value: IntakeScheduleInput }
  | { ok: false; field: IntakeScheduleField; message: string }

export function parseIntakeSchedule(
  input: unknown,
  now: number,
): ParsedIntakeSchedule {
  const raw =
    input != null && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {}
  const localValue =
    typeof raw.nextOpenAt === "string" ? raw.nextOpenAt.trim() : ""
  let nextOpenAt: IsoDateTime | null = null
  if (localValue) {
    nextOpenAt = kstLocalToIso(localValue)
    if (!nextOpenAt)
      return {
        ok: false,
        field: "nextOpenAt",
        message: "다음 접수 일시를 다시 골라 주세요.",
      }
    if (new Date(nextOpenAt).getTime() <= now)
      return {
        ok: false,
        field: "nextOpenAt",
        message: "지난 일시입니다. 앞으로의 접수 일시를 골라 주세요.",
      }
  }
  if (raw.closedNotice != null && typeof raw.closedNotice !== "string")
    return {
      ok: false,
      field: "closedNotice",
      message: "마감 안내문을 읽지 못했습니다.",
    }
  return {
    ok: true,
    value: {
      nextOpenAt,
      closedNotice:
        typeof raw.closedNotice === "string" ? raw.closedNotice.trim() : "",
    },
  }
}
