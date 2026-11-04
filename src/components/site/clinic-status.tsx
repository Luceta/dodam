import { connection } from "next/server"

import { StatusIndicator } from "@/components/site/status-indicator"
import { getClinicStatus } from "@/lib/clinic-status"
import type { ClinicStatus } from "@/lib/clinic-status/types"
import { getClinicHours, getClosures } from "@/lib/content/queries"

// 진료 상태 표시(F002): 색 점 + 글자. 상태 4종과 색 토큰의 매핑은 확인 필요 20번이라 임시 매핑이다.
const toneByKind = {
  open: "open",
  lunch: "break",
  closedHours: "closed",
  closedDay: "closed",
} as const satisfies Record<ClinicStatus["kind"], "open" | "break" | "closed">

function ClinicStatusLabel({ status }: { status: ClinicStatus }) {
  return (
    <StatusIndicator tone={toneByKind[status.kind]} className="font-medium">
      {status.label}
    </StatusIndicator>
  )
}

// 접속 시점의 진료 상태. 요청마다 현재 시각을 읽으므로 부르는 쪽이 <Suspense> 로 감싼다(PRD 13-4).
// 진료시간·휴진은 캐시된 조회 함수에서 읽고, 현재 시각 비교만 요청 시점에 한다.
async function ClinicStatusNow() {
  await connection()
  const [hours, closures] = await Promise.all([getClinicHours(), getClosures()])
  return (
    <ClinicStatusLabel status={getClinicStatus(new Date(), hours, closures)} />
  )
}

export { ClinicStatusLabel, ClinicStatusNow }
