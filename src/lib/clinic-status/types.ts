// 진료 상태(F002)의 타입. PRD 13-4: 판단 기준은 한국 표준시, 시간 구간은 시작 포함·종료 미포함.
// 이 파일은 타입과 함수 시그니처만 둔다. 계산 구현과 경계값 테스트는 Task 009 에서 한다.
// 상태 색 매핑은 확인 필요 20번이라 여기서 정하지 않는다.
// 공휴일을 휴진일에 넣는 시점은 확인 필요 23번이다.

import type { ClinicHours, Closure } from "../content/types"

/** 진료 중 / 점심시간 / 진료 시간 아님 / 휴진 */
export type ClinicStatusKind = "open" | "lunch" | "closedHours" | "closedDay"

export const clinicStatusLabels = {
  open: "진료 중",
  lunch: "점심시간",
  closedHours: "진료 시간 아님",
  closedDay: "휴진",
} as const satisfies Record<ClinicStatusKind, string>

export type ClinicStatus = {
  kind: ClinicStatusKind
  /** 화면에 보일 글자. clinicStatusLabels 의 값 */
  label: (typeof clinicStatusLabels)[ClinicStatusKind]
  /** 휴진·단축 진료가 상태를 정했다면 그 휴진 데이터의 id */
  closureId?: Closure["id"]
}

/**
 * 접속 시점의 한국 시각으로 진료 상태를 계산한다.
 * 순수 함수다. 현재 시각(now)은 호출하는 쪽이 요청 시점에 만들어 넘긴다.
 * "use cache" 함수 안에서 new Date() 를 부르지 않기 위해서다(PRD 13-4, 규칙 5.5).
 * 구현은 Task 009.
 */
export type GetClinicStatus = (
  now: Date,
  hours: ClinicHours,
  closures: readonly Closure[],
) => ClinicStatus
