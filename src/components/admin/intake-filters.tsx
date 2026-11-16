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

import { hashIntakeSearch } from "./actions"

// 관리자 초진접수 목록 위의 필터·전화번호·생년월일 찾기(PRD 17-2 초진접수 조회 2차, F030). 모든 역할이 쓴다(PRD 16장).
// - 기간·처리 상태·희망 의사는 주소의 검색 조건으로 넘긴다(next/form, 쪽은 1쪽부터). 조건은 admin-filter.ts 가 읽는다.
// - 전화번호는 전체 번호나 뒷자리 4자리, 생년월일은 주민등록번호 앞 6자리로 찾는다(사용자 요청 2026-11-16).
//   서버 액션이 해시로 바꿔 주고 주소에는 해시만 남긴다(평문은 주소·기록에 없다). 이름은 암호화되어 있어 찾을 수 없다.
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
        {/* 전화번호·생년월일로 찾은 결과 안에서 조건을 바꾸면 그 찾기 조건도 이어 간다 */}
        {filter.phoneHash ? (
          <input type="hidden" name="ph" value={filter.phoneHash} />
        ) : null}
        {filter.phoneLast4Hash ? (
          <input type="hidden" name="p4" value={filter.phoneLast4Hash} />
        ) : null}
        {filter.birthDateHash ? (
          <input type="hidden" name="bd" value={filter.birthDateHash} />
        ) : null}
        {filter.samePhoneAs ? (
          <input type="hidden" name="dup" value={filter.samePhoneAs} />
        ) : null}
        <Button type="submit">조건 적용</Button>
      </Form>

      <IntakeSearch filter={filter} />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-body text-foreground" role="status">
          {filtered ? "조건에 맞는 글" : "전체"} {totalDocs}건
          {searchLabel(filter) ? (
            <span className="ml-2 text-label text-muted-foreground">
              ({searchLabel(filter)}로 찾은 결과)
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

/** "전화번호 뒷자리·생년월일"처럼 지금 찾기 조건의 이름. 없으면 "" */
function searchLabel(filter: IntakeFilter): string {
  return [
    filter.phoneHash ? "전화번호" : "",
    filter.phoneLast4Hash ? "전화번호 뒷자리" : "",
    filter.birthDateHash ? "생년월일" : "",
    filter.samePhoneAs ? "같은 전화번호" : "",
  ]
    .filter(Boolean)
    .join("·")
}

type SearchError = { field: "phone" | "birth"; message: string }

function IntakeSearch({ filter }: { filter: IntakeFilter }) {
  const router = useRouter()
  const id = useId()
  const [error, setError] = useState<SearchError | null>(null)
  const [pending, startTransition] = useTransition()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const data = new FormData(form)
    const input = {
      phone: String(data.get("phone") ?? ""),
      birth: String(data.get("birth") ?? ""),
    }
    startTransition(async () => {
      const result = await hashIntakeSearch(input).catch(() => ({
        ok: false as const,
        field: undefined,
        message: "찾지 못했습니다. 다시 시도해 주세요.",
      }))
      if (!result.ok) {
        setError({ field: result.field ?? "phone", message: result.message })
        return
      }
      setError(null)
      // 입력한 번호는 화면에 남기지 않는다. 새로 찾으면 앞의 찾기 조건은 바꾼다(기간·상태·의사 조건은 이어 간다)
      form.reset()
      router.push(
        `/admin${intakeFilterQuery({
          ...filter,
          phoneHash: undefined,
          phoneLast4Hash: undefined,
          birthDateHash: undefined,
          samePhoneAs: undefined,
          ...result.search,
        })}`,
      )
    })
  }

  const describedBy = (field: SearchError["field"]) =>
    error?.field === field ? `${id}-hint ${id}-error` : `${id}-hint`

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-1"
      aria-label="전화번호·생년월일로 찾기"
    >
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <div className="flex flex-col gap-1">
          <label
            htmlFor={`${id}-phone`}
            className="text-label font-medium text-foreground"
          >
            전화번호
          </label>
          <Input
            id={`${id}-phone`}
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            placeholder="010-0000-0000 또는 1234"
            className="w-56 max-w-full"
            aria-invalid={error?.field === "phone" ? true : undefined}
            aria-describedby={describedBy("phone")}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor={`${id}-birth`}
            className="text-label font-medium text-foreground"
          >
            생년월일
          </label>
          <Input
            id={`${id}-birth`}
            name="birth"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            placeholder="900101"
            className="w-32 max-w-full"
            aria-invalid={error?.field === "birth" ? true : undefined}
            aria-describedby={describedBy("birth")}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button type="submit" variant="outline" disabled={pending}>
            찾기
          </Button>
          {pending ? (
            <LoadingSpinner
              label="전화번호·생년월일 찾기 결과"
              className="ml-1"
            />
          ) : null}
        </div>
      </div>
      <p id={`${id}-hint`} className="text-caption text-muted-foreground">
        전화번호는 전체 번호나 뒷자리 4자리, 생년월일은 주민등록번호 앞 6자리로
        찾습니다. 둘 다 넣으면 둘 다 맞는 글만 나옵니다. 이름으로는 찾을 수
        없습니다.
      </p>
      {error ? (
        <FieldError id={`${id}-error`}>{error.message}</FieldError>
      ) : null}
    </form>
  )
}

export { IntakeFilters }
