"use client"

import { useRouter } from "next/navigation"
import { useEffect, useId, useRef, useState, useTransition } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FieldError, FormField } from "@/components/site/form-field"
import { Input } from "@/components/site/input"
import { LoadingSpinner } from "@/components/site/loading-spinner"
import { StatusIndicator } from "@/components/site/status-indicator"
import {
  assignableRoles,
  isAssignableRole,
  STAFF_PASSWORD_MIN_LENGTH,
  type AssignableRole,
  type DeleteRefusal,
  type RoleChangeRefusal,
  type StaffRole,
  type TemporaryPasswordRefusal,
} from "@/lib/staff"

import {
  changeStaffRole,
  createStaffAccount,
  deleteStaffAccount,
  issueTemporaryPassword,
} from "./actions"
import { AdminConfirm, AdminPopup } from "./admin-popup"

// 원장 전용 관리자 계정 화면(사용자 결정 2026-11-07, 2026-11-14). 원장이 어드민을 운영할 관리자를 정해 계정을 만들고,
// 역할을 바꾸고, 비밀번호를 잊은 계정에 임시 비밀번호를 정해 주고, 그만두면 계정을 지운다. 열람 기록에는 볼 때의 이름·이메일이 남는다.
// 본인 카드에는 버튼이 없다(본인 비밀번호는 Payload 계정 화면에서 바꾼다).
// 지우기 확인 질문은 화면 가운데에, 역할 바꾸기·임시 비밀번호 창은 카드 바로 아래에 떠서 뜨는 작은 창이다(admin-popup.tsx).
// 어느 창도 계정 목록을 밀어내지 않는다(사용자 결정 2026-11-14). 저장한 뒤 화면을 다시 읽는다(intake-switch.tsx 와 같은 방식).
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

const refusalMessages: Record<DeleteRefusal, string> = {
  self: "본인 계정은 지울 수 없습니다.",
  "last-director":
    "원장 계정이 하나뿐이라 지울 수 없습니다. 다른 원장 계정을 먼저 만들어 주세요.",
}

const roleChangeRefusalMessages: Record<RoleChangeRefusal, string> = {
  self: "본인 역할은 바꿀 수 없습니다.",
  "last-director":
    "원장 계정이 하나뿐이라 다른 역할로 바꿀 수 없습니다. 다른 원장 계정을 먼저 만들어 주세요.",
  "invalid-role": "관리자·원장·직원 중에서 골라 주세요.",
}

const temporaryPasswordRefusalMessages: Record<
  TemporaryPasswordRefusal,
  string
> = {
  self: "본인 비밀번호는 계정 화면에서 바꿔 주세요.",
  "too-short": `임시 비밀번호를 ${STAFF_PASSWORD_MIN_LENGTH}자 이상으로 정해 주세요.`,
}

// 카드 아래에 뜨는 창의 자리. 휴대폰은 카드 폭, 넓은 화면은 카드 오른쪽 끝에 맞춘다
const cardPopupClass = "top-full right-0 mt-2 w-full sm:w-md"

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
          어드민을 운영할 관리자 계정을 만들고 역할을 정해 주세요. 비밀번호를
          잊은 관리자에게는 임시 비밀번호를 정해 직접 전해 주세요. 관리자가
          그만두면 계정을 지워 주세요. 바로 로그인할 수 없게 되고, 누가 원문을
          봤는지는 열람 기록에 이름·이메일로 남습니다.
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

type CardPopup = "role" | "password" | "delete"
type CardMessage = { kind: "done" | "error"; text: string }

function StaffAccountCard({
  account,
  isSelf,
}: {
  account: StaffAccountRow
  isSelf: boolean
}) {
  const router = useRouter()
  const [popup, setPopup] = useState<CardPopup | null>(null)
  const [popupError, setPopupError] = useState<string | null>(null)
  const [message, setMessage] = useState<CardMessage | null>(null)
  const [pending, startTransition] = useTransition()
  const roleButton = useRef<HTMLButtonElement>(null)
  const passwordButton = useRef<HTMLButtonElement>(null)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  // 처리 중에는 버튼이 disabled 라 포커스가 안 걸린다. 끝난 뒤 옮긴다(intake-schedule.tsx 와 같다)
  const focusAfterPending = useRef<(() => void) | null>(null)
  const titleId = useId()
  const fieldId = useId()
  const name = account.name || account.email

  useEffect(() => {
    if (pending || !focusAfterPending.current) return
    const focus = focusAfterPending.current
    focusAfterPending.current = null
    focus()
  }, [pending])

  // 창을 열면 포커스를 창 안으로 옮긴다. 지우기는 취소 버튼, 역할은 고른 역할, 비밀번호는 입력 칸이다
  useEffect(() => {
    if (popup === "delete") cancelRef.current?.focus()
    else if (popup === "role")
      document
        .querySelector<HTMLInputElement>(
          `input[name="${fieldId}-role"]:checked`,
        )
        ?.focus()
    else if (popup === "password") document.getElementById(fieldId)?.focus()
  }, [popup, fieldId])

  function open(next: CardPopup) {
    setPopupError(null)
    setMessage(null)
    setPopup((current) => (current === next ? null : next))
  }

  function close(which: CardPopup, returnFocus = true) {
    setPopup(null)
    setPopupError(null)
    if (!returnFocus) return
    const opener = {
      role: roleButton,
      password: passwordButton,
      delete: deleteButton,
    }[which]
    opener.current?.focus()
  }

  function confirmDelete() {
    startTransition(async () => {
      const result = await deleteStaffAccount(account.id)
      setPopup(null)
      if (result.ok) {
        // 지우면 이 카드가 목록에서 사라진다
        router.refresh()
        return
      }
      setMessage({
        kind: "error",
        text: result.refusal
          ? refusalMessages[result.refusal]
          : "지우지 못했습니다. 다시 시도해 주세요.",
      })
      focusAfterPending.current = () => deleteButton.current?.focus()
    })
  }

  function submitRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const role = new FormData(event.currentTarget).get(`${fieldId}-role`)
    if (role === account.role) {
      close("role")
      return
    }
    startTransition(async () => {
      const result = await changeStaffRole(
        account.id,
        String(role ?? "") as StaffRole,
      ).catch(() => ({ ok: false as const, refusal: undefined }))
      if (!result.ok) {
        setPopupError(
          result.refusal
            ? roleChangeRefusalMessages[result.refusal]
            : "바꾸지 못했습니다. 다시 시도해 주세요.",
        )
        return
      }
      setPopup(null)
      setMessage({
        kind: "done",
        text: `역할을 ${isAssignableRole(role) ? roleLabels[role] : ""}(으)로 바꿨습니다. 그 계정의 다음 화면부터 메뉴와 권한에 반영됩니다.`,
      })
      focusAfterPending.current = () => roleButton.current?.focus()
      router.refresh()
    })
  }

  function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const password = String(
      new FormData(event.currentTarget).get("password") ?? "",
    )
    startTransition(async () => {
      const result = await issueTemporaryPassword(account.id, password).catch(
        () => ({ ok: false as const, refusal: undefined }),
      )
      if (!result.ok) {
        setPopupError(
          result.refusal
            ? temporaryPasswordRefusalMessages[result.refusal]
            : "정하지 못했습니다. 다시 시도해 주세요.",
        )
        focusAfterPending.current = () =>
          document.getElementById(fieldId)?.focus()
        return
      }
      // 창을 닫으면 입력 칸도 함께 사라져 입력값이 남지 않는다
      setPopup(null)
      setMessage({
        kind: "done",
        text: "임시 비밀번호를 정했습니다. 임시 비밀번호는 직접 전해 주세요. 첫 로그인 뒤 계정 화면에서 바꾸라고 안내해 주세요. 이 계정은 다른 기기에서도 로그아웃되었습니다.",
      })
      focusAfterPending.current = () => passwordButton.current?.focus()
    })
  }

  // 역할 창에서 처음 골라 둘 역할. 지금 역할이고, 고를 수 없는 역할이면 첫 역할(관리자)이다
  const initialRole: AssignableRole = isAssignableRole(account.role)
    ? account.role
    : assignableRoles[0]

  return (
    <SiteCard className="relative flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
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
          <div role={message.kind === "error" ? "alert" : "status"}>
            {message.kind === "error" ? (
              <FieldError>{message.text}</FieldError>
            ) : (
              <p className="text-label text-foreground">{message.text}</p>
            )}
          </div>
        ) : null}
      </div>
      {isSelf ? null : (
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            ref={roleButton}
            type="button"
            variant="outline"
            aria-haspopup="dialog"
            aria-expanded={popup === "role"}
            disabled={pending}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => open("role")}
          >
            역할 바꾸기
          </Button>
          <Button
            ref={passwordButton}
            type="button"
            variant="outline"
            aria-haspopup="dialog"
            aria-expanded={popup === "password"}
            disabled={pending}
            onClick={() => open("password")}
          >
            임시 비밀번호
          </Button>
          <Button
            ref={deleteButton}
            type="button"
            variant="outline"
            aria-haspopup="dialog"
            aria-expanded={popup === "delete"}
            disabled={pending}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => open("delete")}
          >
            삭제
          </Button>
        </div>
      )}
      {popup === "role" ? (
        <AdminPopup
          labelledBy={titleId}
          onClose={(reason) => close("role", reason !== "outside")}
          closeOnOutside
          locked={pending}
          className={cardPopupClass}
        >
          <form noValidate onSubmit={submitRole}>
            <AdminConfirm
              titleId={titleId}
              title={`${name} 역할 바꾸기`}
              description="바꾼 역할은 그 계정의 다음 화면부터 메뉴와 권한에 반영됩니다."
              error={popupError ? <FieldError>{popupError}</FieldError> : null}
              actions={
                <>
                  {pending ? (
                    <LoadingSpinner label="역할 바꾸기 결과" className="mr-1" />
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending}
                    onClick={() => close("role")}
                  >
                    취소
                  </Button>
                  <Button type="submit" disabled={pending}>
                    바꾸기
                  </Button>
                </>
              }
            >
              <fieldset>
                <legend className="sr-only">역할</legend>
                <div className="flex flex-wrap gap-x-6">
                  {assignableRoles.map((role) => (
                    <label
                      key={role}
                      className="flex min-h-11 items-center gap-3 text-body text-foreground"
                    >
                      <input
                        type="radio"
                        name={`${fieldId}-role`}
                        value={role}
                        defaultChecked={role === initialRole}
                        disabled={pending}
                        className="size-5 shrink-0 accent-primary focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      {roleLabels[role]}
                    </label>
                  ))}
                </div>
              </fieldset>
            </AdminConfirm>
          </form>
        </AdminPopup>
      ) : null}
      {popup === "password" ? (
        // 입력 중인 창이라 바깥을 눌러도 닫지 않는다(admin-popup.tsx)
        <AdminPopup
          labelledBy={titleId}
          onClose={() => close("password")}
          locked={pending}
          className={cardPopupClass}
        >
          <form noValidate onSubmit={submitPassword}>
            <AdminConfirm
              titleId={titleId}
              title={`${name} 임시 비밀번호 정하기`}
              description="정하면 이 계정은 다른 기기에서도 로그아웃됩니다. 로그인 실패로 잠겨 있었으면 함께 풀립니다."
              actions={
                <>
                  {pending ? (
                    <LoadingSpinner
                      label="임시 비밀번호 저장 결과"
                      className="mr-1"
                    />
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending}
                    onClick={() => close("password")}
                  >
                    취소
                  </Button>
                  <Button type="submit" disabled={pending}>
                    정하기
                  </Button>
                </>
              }
            >
              <FormField
                id={fieldId}
                label="임시 비밀번호"
                required
                hint={`${STAFF_PASSWORD_MIN_LENGTH}자 이상. 직접 전하고, 첫 로그인 뒤 계정 화면에서 바꾸게 해 주세요.`}
                error={popupError ?? undefined}
              >
                <Input
                  id={fieldId}
                  name="password"
                  type="password"
                  required
                  minLength={STAFF_PASSWORD_MIN_LENGTH}
                  autoComplete="new-password"
                  readOnly={pending}
                  aria-invalid={popupError ? true : undefined}
                  aria-describedby={
                    popupError
                      ? `${fieldId}-hint ${fieldId}-error`
                      : `${fieldId}-hint`
                  }
                />
              </FormField>
            </AdminConfirm>
          </form>
        </AdminPopup>
      ) : null}
      {popup === "delete" ? (
        <AdminPopup
          labelledBy={titleId}
          onClose={(reason) => close("delete", reason !== "outside")}
          closeOnOutside
          locked={pending}
          className="fixed top-1/2 left-1/2 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 shadow-lg"
        >
          <AdminConfirm
            titleId={titleId}
            title={`${name} 계정을 지울까요?`}
            description="지우면 되돌릴 수 없습니다. 열람 기록에는 이름·이메일이 남습니다."
            actions={
              <>
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => close("delete")}
                >
                  취소
                </Button>
                <Button
                  type="button"
                  disabled={pending}
                  onClick={confirmDelete}
                >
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
  const [message, setMessage] = useState<CardMessage | null>(null)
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
            {assignableRoles.map((role) => (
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
