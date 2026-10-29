// Phase 2 더미: 이번 달 휴진(PRD 7-6, 팝업 예시). Task 009 에서 ContentProvider.getClosures 로 바뀐다.
import type { Closure } from "@/lib/content/types"
import { isoDateTime } from "@/lib/kst"

export const closures: readonly Closure[] = [
  {
    id: 1,
    startDate: isoDateTime("2026-10-02T15:00:00.000Z"),
    endDate: isoDateTime("2026-10-02T15:00:00.000Z"),
    kind: "full",
    homeLabel: "개천절",
    showBanner: true,
    includeInSchedule: true,
  },
  {
    id: 2,
    startDate: isoDateTime("2026-10-08T15:00:00.000Z"),
    endDate: isoDateTime("2026-10-08T15:00:00.000Z"),
    kind: "full",
    homeLabel: "한글날",
    showBanner: true,
    includeInSchedule: true,
  },
]
