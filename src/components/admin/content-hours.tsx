"use client"

import { useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { Input } from "@/components/site/input"

import { saveClinicHours } from "./content-actions"
import {
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import { ContentHeader } from "./content-shared"
import type { AdminHoursDay } from "./content-types"

// 2차 어드민 진료시간 관리(사용자 요청 2026-12-15: 오시는 길 진료시간을 시간 입력으로 바꾸기).
// 월~일 한 줄씩: "휴진" 체크, 진료 시작~종료, 점심 시작~종료. 시각은 브라우저 시간 입력칸(<input type="time">)으로 고른다.
// 폭이 좁아지면 점심 줄은 요일 칸 아래가 아니라 진료 줄 아래 같은 시작선으로 내려간다(사용자 요청 2026-12-24).
// "점심시간 없음"을 켜면 점심 칸을 비운다(토요일처럼). 휴진 요일은 시각 칸을 숨긴다(저장도 하지 않는다).
// 위쪽 "저장"을 누르면 saveClinicHours 로 한 번에 저장한다. 시각 순서가 틀리면 서버가 요일을 적은 문구를 돌려준다.
// 공개 화면 문구(오시는 길 표·홈 문의 영역 등)는 lib/content/hours.ts 가 시간이 같은 요일끼리 묶어 만든다.

type TimeKey = "start" | "end" | "lunchStart" | "lunchEnd"

const timeId = (day: string, key: TimeKey) => `hours-${day}-${key}`

function AdminContentHours({
  days: initialDays,
}: {
  days: readonly AdminHoursDay[]
}) {
  const [days, setDays] = useState(initialDays)
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  const saveButton = useRef<HTMLButtonElement>(null)
  const focusLater = usePendingFocus(saving)

  function edit(day: string, patch: Partial<AdminHoursDay>) {
    setDays((current) =>
      current.map((row) => (row.day === day ? { ...row, ...patch } : row)),
    )
    reset()
  }

  function save() {
    const input = days.map(
      ({ day, isClosed, start, end, lunchStart, lunchEnd }) => ({
        day,
        isClosed,
        start,
        end,
        lunchStart,
        lunchEnd,
      }),
    )
    runSave(() => saveClinicHours(input), {
      onSettled: () => focusLater(() => saveButton.current?.focus()),
    })
  }

  const timeInput = (row: AdminHoursDay, key: TimeKey, label: string) => (
    <label className="flex w-36 flex-col gap-1 text-label text-muted-foreground">
      {label}
      <Input
        id={timeId(row.day, key)}
        type="time"
        className="w-full"
        value={row[key]}
        readOnly={saving}
        aria-label={`${row.label} ${label}`}
        onChange={(event) => edit(row.day, { [key]: event.target.value })}
      />
    </label>
  )

  return (
    <div className="flex flex-col gap-6">
      <ContentHeader
        title="진료시간"
        actions={
          <SaveStatus
            saving={saving}
            state={saveState}
            label="진료시간 저장 결과"
          />
        }
        save={
          <Button
            ref={saveButton}
            type="button"
            className="min-w-20"
            disabled={saving}
            onClick={save}
          >
            저장
          </Button>
        }
      />
      <SaveFailure state={saveState} />
      <p className="text-label text-muted-foreground">
        요일마다 진료 시작·종료와 점심시간을 고릅니다. 시간이 같은 요일은
        홈페이지에서 &quot;월~금&quot;처럼 묶어서 보입니다. 공휴일 휴진 안내는
        그대로 붙습니다.
      </p>
      <SiteCard>
        {/* 칸 배치는 창 폭이 아니라 이 상자 폭으로 정한다. 관리자 메뉴가 열려 상자가 좁을 때 시간 칸이 밖으로 넘치지 않게 한다 */}
        <ul className="@container flex flex-col">
          {days.map((row) => {
            const noLunch = !row.lunchStart && !row.lunchEnd
            return (
              <li
                key={row.day}
                className="flex flex-col gap-3 border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0 @lg:flex-row @lg:items-start @lg:gap-x-6"
              >
                <div className="flex w-28 shrink-0 flex-col gap-2">
                  <h2 className="text-body-lg font-bold text-foreground">
                    {row.label}
                  </h2>
                  <label className="flex items-center gap-2 text-body">
                    <input
                      type="checkbox"
                      className="size-5"
                      checked={row.isClosed}
                      disabled={saving}
                      onChange={(event) =>
                        edit(row.day, { isClosed: event.target.checked })
                      }
                    />
                    휴진
                  </label>
                </div>
                {/* 진료·점심을 한 칸에 묶어, 좁아지면 점심이 요일 칸이 아니라 진료 아래로 내려가게 한다.
                    이 칸이 시간 칸 두 개(144px씩)보다 좁으면(20rem 미만, 360px 휴대폰) 시작·종료를 위아래로 놓고 물결은 숨긴다 */}
                <div className="@container flex min-w-0 flex-1 flex-wrap items-end gap-x-6 gap-y-3">
                  {row.isClosed ? (
                    <p className="pb-2 text-body text-muted-foreground">
                      이 요일은 휴진으로 보입니다.
                    </p>
                  ) : (
                    <>
                      <div className="flex items-end gap-2 @max-[20rem]:flex-col @max-[20rem]:items-start">
                        {timeInput(row, "start", "진료 시작")}
                        <span className="pb-3 @max-[20rem]:hidden" aria-hidden>
                          ~
                        </span>
                        {timeInput(row, "end", "진료 종료")}
                      </div>
                      <div className="flex flex-wrap items-end gap-2">
                        {/* 점심 시작~종료는 한 덩어리라 줄바꿈되면 "점심시간 없음"만 아래로 내려간다 */}
                        {noLunch ? null : (
                          <div className="flex items-end gap-2 @max-[20rem]:flex-col @max-[20rem]:items-start">
                            {timeInput(row, "lunchStart", "점심 시작")}
                            <span
                              className="pb-3 @max-[20rem]:hidden"
                              aria-hidden
                            >
                              ~
                            </span>
                            {timeInput(row, "lunchEnd", "점심 종료")}
                          </div>
                        )}
                        <label className="flex items-center gap-2 pb-2 text-body">
                          <input
                            type="checkbox"
                            className="size-5"
                            checked={noLunch}
                            disabled={saving}
                            onChange={(event) =>
                              edit(
                                row.day,
                                event.target.checked
                                  ? { lunchStart: "", lunchEnd: "" }
                                  : { lunchStart: "13:00", lunchEnd: "14:00" },
                              )
                            }
                          />
                          점심시간 없음
                        </label>
                      </div>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </SiteCard>
    </div>
  )
}

export { AdminContentHours }
