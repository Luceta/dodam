"use client"

import { useRouter } from "next/navigation"
import { useEffect, useId, useRef, useState, useTransition } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FieldError, FormField } from "@/components/site/form-field"
import { Input } from "@/components/site/input"
import { StatusIndicator } from "@/components/site/status-indicator"
import {
  STAFF_PASSWORD_MIN_LENGTH,
  type DeleteRefusal,
  type StaffRole,
} from "@/lib/staff"

import { createStaffAccount, deleteStaffAccount } from "./actions"
import { AdminConfirm, AdminPopup } from "./admin-popup"

// 원장 전용 관리자 계정 화면(사용자 결정 2026-11-07). 원장이 어드민을 운영할 관리자를 정해 계정을 만들고,
// 관리자가 그만두면 계정을 지운다. 목록·새 계정 추가·삭제만 한다. 열람 기록에는 볼 때의 이름·이메일이 남는다.
// 지우기 전에 확인 질문을 띄우고, 지운 뒤 화면을 다시 읽는다(intake-switch.tsx 와 같은 방식).
// 확인 질문은 화면 가운데에 떠서 뜨는 작은 창이다(admin-popup.tsx). 계정 목록을 밀어내지 않는다(사용자 결정 2026-11-14).
export type StaffAccountRow = {
  id: number
  name: string
  email: string
  role: StaffRole
  isActive: boolean
}

const roleLabels: Record<StaffRole, string> = {
  director: "원장",
  manager: "관리자",
  staff: "직원",
}

// 새로 만들 수 있는 역할. "직원"은 운영 흐름에 없어 고르지 않는다(기존 직원 계정은 목록에 그대로 보인다)
const creatableRoles = [
  "manager",
  "director",
] as const satisfies readonly StaffRole[]

const refusalMessages: Record<DeleteRefusal, string> = {
  self: "본인 계정은 지울 수 없습니다.",
  "last-director":
    "원장 계정이 하나뿐이라 지울 수 없습니다. 다른 원장 계정을 먼저 만들어 주세요.",
}

function StaffAccounts({
  accounts,
  currentUserId,
}: {
  accounts: readonly StaffAccountRow[]
  currentUserId: number
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-display-2 font-bold text-foreground">
          관리자 계정
        </h1>
        <p className="text-body text-muted-foreground">
          어드민을 운영할 관리자 계정을 만들어 주세요. 관리자가 그만두면 계정을
          지워 주세요. 바로 로그인할 수 없게 되고, 누가 원문을 봤는지는 열람
          기록에 이름·이메일로 남습니다.
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {accounts.map((account) => (
          <li key={account.id}>
            <StaffAccountCard
              account={account}
              isSelf={account.id === currentUserId}
            />
          </li>
        ))}
      </ul>
      <NewStaffForm />
    </div>
  )
}

function StaffAccountCard({
  account,
  isSelf,
}: {
  account: StaffAccountRow
  isSelf: boolean
}) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const deleteRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  // 지우지 못했을 때 저장이 끝난 뒤 삭제 버튼으로 포커스를 돌린다(처리 중에는 버튼이 disabled 라 포커스가 안 걸린다)
  const returnFocus = useRef(false)
  const titleId = useId()

  // 확인 질문을 열면 포커스를 질문 안(취소 버튼)으로 옮긴다(intake-switch.tsx 와 같은 방식)
  useEffect(() => {
    if (confirming) cancelRef.current?.focus()
  }, [confirming])

  useEffect(() => {
    if (returnFocus.current && !pending) {
      returnFocus.current = false
      deleteRef.current?.focus()
    }
  }, [pending])

  function confirm() {
    startTransition(async () => {
      const result = await deleteStaffAccount(account.id)
      setConfirming(false)
      if (result.ok) {
        // 지우면 이 카드가 목록에서 사라진다
        router.refresh()
        return
      }
      setMessage(
        result.refusal
          ? refusalMessages[result.refusal]
          : "지우지 못했습니다. 다시 시도해 주세요.",
      )
      returnFocus.current = true
    })
  }

  return (
    <SiteCard className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-body font-bold text-foreground">
          {account.name || "이름 없음"}
          {isSelf ? (
            <span className="ml-2 text-label font-normal text-muted-foreground">
              (나)
            </span>
          ) : null}
        </p>
        <p className="text-label break-all text-muted-foreground">
          {account.email} · {roleLabels[account.role]}
        </p>
        {account.isActive ? null : (
          <StatusIndicator tone="closed">
            비활성(로그인할 수 없음)
          </StatusIndicator>
        )}
        {message ? (
          <div role="alert">
            <FieldError>{message}</FieldError>
          </div>
        ) : null}
      </div>
      {isSelf ? null : (
        <Button
          ref={deleteRef}
          type="button"
          variant="outline"
          className="md:min-w-32"
          aria-haspopup="dialog"
          aria-expanded={confirming}
          disabled={pending}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => setConfirming((open) => !open)}
        >
          삭제
        </Button>
      )}
      {confirming ? (
        <AdminPopup
          labelledBy={titleId}
          onClose={(reason) => {
            setConfirming(false)
            if (reason !== "outside") deleteRef.current?.focus()
          }}
          closeOnOutside
          locked={pending}
          className="fixed top-1/2 left-1/2 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 shadow-lg"
        >
          <AdminConfirm
            titleId={titleId}
            title={`${account.name || account.email} 계정을 지울까요?`}
            description="지우면 되돌릴 수 없습니다. 열람 기록에는 이름·이메일이 남습니다."
            actions={
              <>
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => {
                    setConfirming(false)
                    deleteRef.current?.focus()
                  }}
                >
                  취소
                </Button>
                <Button type="button" disabled={pending} onClick={confirm}>
                  삭제
                </Button>
              </>
            }
          />
        </AdminPopup>
      ) : null}
    </SiteCard>
  )
}

function NewStaffForm() {
  const router = useRouter()
  const formId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [message, setMessage] = useState<{
    kind: "done" | "error"
    text: string
  } | null>(null)
  const [pending, startTransition] = useTransition()
  const id = (name: string) => `${formId}-${name}`

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    startTransition(async () => {
      const result = await createStaffAccount({
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        role: String(form.get("role") ?? "manager") as StaffRole,
        password: String(form.get("password") ?? ""),
      })
      if (result.ok && result.result === "created") {
        formRef.current?.reset()
        setMessage({
          kind: "done",
          text: "계정을 만들었습니다. 임시 비밀번호를 관리자에게 직접 전하고, 처음 로그인한 뒤 계정 화면에서 비밀번호를 바꾸게 해 주세요.",
        })
        router.refresh()
      } else if (result.ok && result.result === "exists") {
        setMessage({
          kind: "error",
          text: "이미 같은 이메일의 계정이 있습니다.",
        })
      } else if (result.ok && result.result === "invalid") {
        setMessage({
          kind: "error",
          text: `이름·이메일을 입력하고 임시 비밀번호를 ${STAFF_PASSWORD_MIN_LENGTH}자 이상으로 정해 주세요.`,
        })
      } else {
        setMessage({
          kind: "error",
          text: "저장하지 못했습니다. 다시 시도해 주세요.",
        })
      }
    })
  }

  return (
    <SiteCard>
      <h2 className="text-body-lg font-bold text-foreground">새 관리자 추가</h2>
      <form
        ref={formRef}
        onSubmit={submit}
        className="mt-4 flex flex-col gap-4"
        aria-describedby={message ? id("message") : undefined}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FormField id={id("name")} label="이름" required>
            <Input id={id("name")} name="name" required autoComplete="off" />
          </FormField>
          <FormField id={id("email")} label="이메일" required>
            <Input
              id={id("email")}
              name="email"
              type="email"
              required
              autoComplete="off"
            />
          </FormField>
        </div>
        <fieldset className="flex flex-col gap-1">
          <legend className="text-label font-medium text-foreground">
            역할
          </legend>
          <div className="mt-1 flex flex-wrap gap-x-6">
            {creatableRoles.map((role) => (
              <label
                key={role}
                className="flex min-h-11 items-center gap-3 text-body text-foreground"
              >
                <input
                  type="radio"
                  name="role"
                  value={role}
                  defaultChecked={role === "manager"}
                  className="size-5 shrink-0 accent-primary focus-visible:ring-2 focus-visible:ring-ring"
                />
                {roleLabels[role]}
              </label>
            ))}
          </div>
        </fieldset>
        <FormField
          id={id("password")}
          label="임시 비밀번호"
          required
          hint={`${STAFF_PASSWORD_MIN_LENGTH}자 이상. 관리자에게 직접 전하고, 처음 로그인한 뒤 바꾸게 해 주세요.`}
        >
          <Input
            id={id("password")}
            name="password"
            type="password"
            required
            minLength={STAFF_PASSWORD_MIN_LENGTH}
            autoComplete="new-password"
            aria-describedby={id("password-hint")}
          />
        </FormField>
        {message ? (
          <div
            id={id("message")}
            role={message.kind === "error" ? "alert" : "status"}
          >
            {message.kind === "error" ? (
              <FieldError>{message.text}</FieldError>
            ) : (
              <p className="text-label text-foreground">{message.text}</p>
            )}
          </div>
        ) : null}
        <div>
          <Button type="submit" disabled={pending}>
            계정 만들기
          </Button>
        </div>
      </form>
    </SiteCard>
  )
}

export { StaffAccounts }
