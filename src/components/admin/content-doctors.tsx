import { SiteCard } from "@/components/site/card"
import type { WeeklyScheduleStatus } from "@/lib/content/types"
import { cn } from "@/lib/utils"

import type { AdminDoctor } from "./content-dummy"
import { ContentHeader, PersonRow } from "./content-shared"

// 2차 어드민 의료진 관리(PRD 17-1 의료진 관리, 어드민 와이어프레임 버전 8 #doctors). 정적 마크업이다.
// 원장 세 분 각각 사진 + "사진 바꾸기", 진료 요일 월~토 버튼. 역서는 편집 칸이 없다.
// 요일 버튼은 누를 때마다 진료 → 오전만 → 휴진으로 바뀐다(동작은 Task 024). 상태는 색과 함께 글자로도 적는다.
const statusView: Record<
  WeeklyScheduleStatus,
  { label: string; className: string }
> = {
  open: {
    label: "진료",
    className: "border-primary bg-primary text-primary-foreground",
  },
  morningOnly: {
    label: "오전만",
    className: "border-brand-accent-text bg-brand-accent-soft text-foreground",
  },
  closed: {
    label: "휴진",
    className: "border-input bg-card text-muted-foreground",
  },
}

function AdminContentDoctors({ doctors }: { doctors: readonly AdminDoctor[] }) {
  return (
    <div className="flex flex-col gap-6">
      <ContentHeader title="의료진" />
      <SiteCard>
        <ul className="flex flex-col">
          {doctors.map((doctor) => {
            const headingId = `doctor-${doctor.id}-name`
            const daysId = `doctor-${doctor.id}-days`
            return (
              <PersonRow
                key={doctor.id}
                headingId={headingId}
                displayName={doctor.displayName}
                photo={doctor.photo}
              >
                <div className="flex flex-col gap-2">
                  <p
                    id={daysId}
                    className="text-label font-medium text-muted-foreground"
                  >
                    진료 요일
                  </p>
                  {/* 360px 에서는 3칸 두 줄, 넓어지면 한 줄 */}
                  <div
                    role="group"
                    aria-labelledby={`${headingId} ${daysId}`}
                    className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap"
                  >
                    {doctor.days.map(({ day, label, status }) => {
                      const view = statusView[status]
                      return (
                        <button
                          key={day}
                          type="button"
                          className={cn(
                            "flex min-h-13 flex-col items-center justify-center rounded-lg border px-2 py-1 sm:min-w-16",
                            view.className,
                          )}
                        >
                          <span className="text-body font-bold">{label}</span>
                          <span className="text-caption">{view.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </PersonRow>
            )
          })}
        </ul>
      </SiteCard>
    </div>
  )
}

export { AdminContentDoctors }
