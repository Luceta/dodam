import Link from "next/link"

import { getStaffMembers } from "@/lib/content/queries"
import { cn } from "@/lib/utils"

// 의료진 상세·상담진이 같이 쓰는 탭(F005, F007). 탭마다 주소가 달라 링크이고,
// 선택된 탭은 aria-current="page" 로 정적 표시한다. 전환 동작 없이 페이지 이동이다.
async function getTabs() {
  const doctors = (await getStaffMembers()).filter(
    (member) => member.kind === "doctor",
  )
  return [
    ...doctors.map((doctor) => ({
      key: String(doctor.roomNumber),
      href: `/doctors/${doctor.roomNumber}`,
      label: `${doctor.roomNumber}진료실 ${doctor.name}`,
    })),
    { key: "counselors", href: "/counselors", label: "상담진" },
  ]
}

async function StaffTabs({ current }: { current: string }) {
  const tabs = await getTabs()
  return (
    <nav aria-label="의료진·상담진" className="-mx-4 md:mx-0">
      <ul className="flex gap-2 overflow-x-auto px-4 pb-1 md:px-0">
        {tabs.map((tab) => {
          const selected = tab.key === current
          return (
            <li key={tab.key} className="shrink-0">
              <Link
                href={tab.href}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-lg border px-4 text-label font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-primary bg-primary text-primary-foreground hover:border-main-hover hover:bg-main-hover active:bg-main-hover"
                    : "border-input bg-card text-foreground hover:border-main-hover hover:bg-main-hover hover:text-primary-foreground active:border-main-hover active:bg-main-hover active:text-primary-foreground",
                )}
              >
                {tab.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export { StaffTabs }
