"use client"

import Form from "next/form"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useId, useState, useTransition } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/site/button"
import { FieldError } from "@/components/site/form-field"
import { Input } from "@/components/site/input"
import { LoadingSpinner } from "@/components/site/loading-spinner"
import type { StaffMember } from "@/lib/content/types"
import {
  hasIntakeFilter,
  intakeFilterQuery,
  type IntakeFilter,
} from "@/lib/intake/admin-filter"
import { doctorLabel } from "@/lib/intake/doctor-label"

import { hashIntakePhone } from "./actions"

// 관리자 초진접수 목록 위의 필터·전화번호 검색(PRD 17-2 초진접수 조회 2차, F030). 모든 역할이 쓴다(PRD 16장).
// - 기간·처리 상태·희망 의사는 주소의 검색 조건으로 넘긴다(next/form, 쪽은 1쪽부터). 조건은 admin-filter.ts 가 읽는다.
// - 전화번호는 전체 번호만 찾는다. 서버 액션이 해시로 바꿔 주고 주소에는 해시만 남긴다(번호 평문은 주소·기록에 없다).
//   이름·주민등록번호 앞 7자리는 암호화되어 있어 찾을 수 없다.
// 입력 칸 모양은 site/input.tsx 와 같게 맞춘다(새 색 없음).
const selectClass =
  "min-h-11 rounded-md border border-input bg-card px-3 text-body text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"

function IntakeFilters({
  filter,
  doctors,
  totalDocs,
}: {
  filter: IntakeFilter
  doctors: readonly StaffMember[]
  /** 지금 조건에 맞는 글 수 */
  totalDocs: number
}) {
  const id = useId()
  const filtered = hasIntakeFilter(filter)
  const rooms = doctors
    .filter((doctor) => doctor.roomNumber !== undefined)
    .sort((a, b) => (a.roomNumber ?? 0) - (b.roomNumber ?? 0))

  return (
    <div className="flex flex-col gap-4 pb-4">
      <Form
        action="/admin"
        className="flex flex-wrap items-end gap-x-4 gap-y-3"
        aria-label="접수 글 조건"
      >
        <fieldset className="flex flex-col gap-1">
          <legend className="text-label font-medium text-foreground">
            접수 기간
          </legend>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Input
              type="date"
              name="from"
              aria-label="시작 날짜"
              defaultValue={filter.from ?? ""}
              className="w-auto"
            />
            <span aria-hidden className="text-muted-foreground">
              ~
            </span>
            <Input
              type="date"
              name="to"
              aria-label="끝 날짜"
              defaultValue={filter.to ?? ""}
              className="w-auto"
            />
          </div>
        </fieldset>
        <div className="flex flex-col gap-1">
          <label
            htmlFor={`${id}-status`}
            className="text-label font-medium text-foreground"
          >
            처리 상태
          </label>
          <select
            id={`${id}-status`}
            name="status"
            defaultValue={filter.status ?? ""}
            className={selectClass}
          >
            <option value="">전체</option>
            <option value="waiting">답변대기</option>
            <option value="answered">답변완료</option>
          </select>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <label
            htmlFor={`${id}-doctor`}
            className="text-label font-medium text-foreground"
          >
            희망 의사
          </label>
          <select
            id={`${id}-doctor`}
            name="doctor"
            defaultValue={
              filter.doctor === undefined ? "" : String(filter.doctor)
            }
            className={`${selectClass} max-w-full`}
          >
            <option value="">전체</option>
            <option value="none">{doctorLabel(doctors, undefined)}</option>
            {rooms.map((doctor) => (
              <option key={doctor.id} value={String(doctor.roomNumber)}>
                {doctorLabel(doctors, doctor.roomNumber)}
              </option>
            ))}
          </select>
        </div>
        {/* 전화번호로 찾은 결과 안에서 조건을 바꾸면 그 번호 조건도 이어 간다 */}
        {filter.phoneHash ? (
          <input type="hidden" name="ph" value={filter.phoneHash} />
        ) : null}
        <Button type="submit">조건 적용</Button>
      </Form>

      <PhoneSearch filter={filter} />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-body text-foreground" role="status">
          {filtered ? "조건에 맞는 글" : "전체"} {totalDocs}건
          {filter.phoneHash ? (
            <span className="ml-2 text-label text-muted-foreground">
              (전화번호로 찾은 결과)
            </span>
          ) : null}
        </p>
        {filtered ? (
          <Link
            href="/admin"
            className="inline-flex min-h-11 items-center text-label text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
          >
            조건 지우기
          </Link>
        ) : null}
      </div>
    </div>
  )
}

function PhoneSearch({ filter }: { filter: IntakeFilter }) {
  const router = useRouter()
  const id = useId()
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const phone = String(new FormData(form).get("phone") ?? "")
    startTransition(async () => {
      const result = await hashIntakePhone(phone).catch(() => ({
        ok: false as const,
        message: "찾지 못했습니다. 다시 시도해 주세요.",
      }))
      if (!result.ok) {
        setError(result.message)
        return
      }
      setError(null)
      // 입력한 번호는 화면에 남기지 않는다
      form.reset()
      router.push(
        `/admin${intakeFilterQuery({ ...filter, phoneHash: result.phoneHash })}`,
      )
    })
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-1">
      <label
        htmlFor={`${id}-phone`}
        className="text-label font-medium text-foreground"
      >
        전화번호로 찾기
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id={`${id}-phone`}
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          placeholder="010-0000-0000"
          className="w-56 max-w-full"
          aria-invalid={error ? true : undefined}
          aria-describedby={
            error ? `${id}-phone-hint ${id}-phone-error` : `${id}-phone-hint`
          }
        />
        <Button type="submit" variant="outline" disabled={pending}>
          찾기
        </Button>
        {pending ? (
          <LoadingSpinner label="전화번호 찾기 결과" className="ml-1" />
        ) : null}
      </div>
      <p id={`${id}-phone-hint`} className="text-caption text-muted-foreground">
        전체 번호를 입력해야 찾습니다. 이름·주민등록번호로는 찾을 수 없습니다.
      </p>
      {error ? <FieldError id={`${id}-phone-error`}>{error}</FieldError> : null}
    </form>
  )
}

export { IntakeFilters }
