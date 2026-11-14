import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { Input } from "@/components/site/input"
import { cn } from "@/lib/utils"

import type { AdminCareerGroup, AdminCounselor } from "./content-dummy"
import { ContentHeader, PersonRow } from "./content-shared"

// 2차 어드민 상담진 관리(PRD 17-1 상담진 관리, 어드민 와이어프레임 버전 8 #counselors). 정적 마크업이다.
// 세 분 각각 사진 + "사진 바꾸기", 상담 요일 월~토 켜고 끄기 버튼, 약력 줄 편집.
// 약력은 공개 상담진 화면과 같은 구분(자격 / 경력)별 묶음으로 그린다(사용자 확정, 와이어프레임의 한 목록과 다른 점).
// 와이어프레임처럼 한 분만 약력이 펼쳐져 있고 나머지는 "약력 고치기" 버튼이다. 동작은 Task 024 에서 붙인다.
function AdminContentCounselors({
  counselors,
}: {
  counselors: readonly AdminCounselor[]
}) {
  return (
    <div className="flex flex-col gap-6">
      <ContentHeader title="상담진" />
      <SiteCard>
        <ul className="flex flex-col">
          {counselors.map((counselor) => {
            const headingId = `counselor-${counselor.id}-name`
            const daysId = `counselor-${counselor.id}-days`
            const careersId = `counselor-${counselor.id}-careers`
            return (
              <PersonRow
                key={counselor.id}
                headingId={headingId}
                displayName={counselor.displayName}
                photo={counselor.photo}
              >
                <div className="flex flex-col gap-2">
                  <p
                    id={daysId}
                    className="text-label font-medium text-muted-foreground"
                  >
                    상담 요일
                  </p>
                  <div
                    role="group"
                    aria-labelledby={`${headingId} ${daysId}`}
                    className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap"
                  >
                    {counselor.days.map(({ label, isOn }) => (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={isOn}
                        className={cn(
                          "flex min-h-13 flex-col items-center justify-center rounded-lg border px-2 py-1 sm:min-w-16",
                          isOn
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-card text-muted-foreground",
                        )}
                      >
                        <span className="text-body font-bold">{label}</span>
                        {/* 켜짐·꺼짐을 색만으로 구분하지 않게 글자도 둔다. 낭독기에는 aria-pressed 로 읽힌다 */}
                        <span aria-hidden className="text-caption">
                          {isOn ? "상담" : "–"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
                {counselor.isCareerOpen ? (
                  <div id={careersId} className="flex flex-col gap-4">
                    <h3 className="text-label font-medium text-muted-foreground">
                      약력
                    </h3>
                    {counselor.careerGroups.map((group) => (
                      <CareerGroupEditor
                        key={group.category}
                        counselor={counselor}
                        group={group}
                      />
                    ))}
                  </div>
                ) : (
                  <div>
                    <Button
                      type="button"
                      variant="outline"
                      aria-expanded={false}
                      aria-label={`${counselor.displayName} 약력 고치기`}
                    >
                      약력 고치기
                    </Button>
                  </div>
                )}
              </PersonRow>
            )
          })}
        </ul>
      </SiteCard>
    </div>
  )
}

// 구분 하나: 구분 이름 아래에 줄마다 입력칸 + 삭제(×), 끝에 "+ 줄 추가"
function CareerGroupEditor({
  counselor,
  group,
}: {
  counselor: AdminCounselor
  group: AdminCareerGroup
}) {
  const groupId = `counselor-${counselor.id}-${group.category}`
  return (
    <section aria-labelledby={groupId} className="flex flex-col gap-2">
      <h4 id={groupId} className="text-body font-bold text-foreground">
        {group.label}
      </h4>
      <ul className="flex flex-col gap-2">
        {group.lines.map((line, index) => (
          <li
            key={line}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"
          >
            <Input
              name={`${groupId}-${index}`}
              defaultValue={line}
              aria-label={`${group.label} ${index + 1}번째 줄`}
              autoComplete="off"
            />
            <Button
              type="button"
              variant="outline"
              className="size-11 px-0"
              aria-label={`${group.label} ${index + 1}번째 줄 삭제`}
            >
              <span aria-hidden className="text-body leading-none">
                ×
              </span>
            </Button>
          </li>
        ))}
      </ul>
      <div>
        <Button
          type="button"
          variant="ghost"
          className="px-2 text-muted-foreground"
          aria-label={`${group.label} 줄 추가`}
        >
          + 줄 추가
        </Button>
      </div>
    </section>
  )
}

export { AdminContentCounselors }
