import { useEffect, useRef, useState, useTransition } from "react"

import { FieldError } from "@/components/site/form-field"
import { LoadingSpinner } from "@/components/site/loading-spinner"

// 2차 콘텐츠 관리 화면(내부시설·의료진·상담진·자주 묻는 질문)이 같이 쓰는 저장 상태 표시(Task 024-3 에서 내부시설 화면에서 옮김).
// 모양·문구는 Task 024-2 내부시설 화면 그대로다: 저장 중 로딩 표시(0.4초 넘게 걸릴 때만 보인다) → "저장했습니다."(role="status", 화면 낭독기에만),
// 실패하면 위쪽 막대 아래에 문구(role="alert"). 훅을 쓰므로 클라이언트 컴포넌트에서만 불러온다.

export type SaveState =
  { kind: "idle" } | { kind: "done" } | { kind: "failed"; message: string }

export const SAVE_FAILED = "저장하지 못했습니다. 잠시 후 다시 시도해 주세요."

// 누르는 버튼이 저장·업로드 중 비활성일 때의 모양(shadcn Button 의 disabled 와 같다)
export const rawButtonDisabled =
  "disabled:pointer-events-none disabled:opacity-50"

type ActionResult = { ok: true } | { ok: false; message: string }

/**
 * 저장 버튼 하나의 상태. run 에 Server Action 호출을 넘기면 저장 중·완료·실패를 관리한다.
 * Server Action 호출 자체가 실패하면(망이 끊기는 등) SAVE_FAILED 문구로 바꾼다
 */
function useContentSave() {
  const [state, setState] = useState<SaveState>({ kind: "idle" })
  const [saving, startSave] = useTransition()

  function run<R extends ActionResult>(
    action: () => Promise<R>,
    {
      onSuccess,
      onSettled,
    }: {
      onSuccess?: (result: Extract<R, { ok: true }>) => void
      onSettled?: () => void
    } = {},
  ) {
    setState({ kind: "idle" })
    startSave(async () => {
      let next: SaveState
      try {
        const result = await action()
        if (result.ok) {
          onSuccess?.(result as Extract<R, { ok: true }>)
          next = { kind: "done" }
        } else {
          next = { kind: "failed", message: result.message }
        }
      } catch {
        next = { kind: "failed", message: SAVE_FAILED }
      }
      setState(next)
      onSettled?.()
    })
  }

  return {
    saving,
    state,
    run,
    /** 목록을 고치면 "저장했습니다."를 지운다 */
    reset: () => setState({ kind: "idle" }),
  }
}

/**
 * 다음 렌더 뒤 옮길 포커스. 업로드·저장 중에는 버튼이 disabled 라 포커스가 안 걸려서 끝난 뒤 옮긴다(intake-switch.tsx 와 같다).
 * 돌려준 함수에 포커스 함수를 넘기면 busy 가 풀린 첫 렌더 뒤에 부른다(이벤트 처리·저장 완료 때 부른다)
 */
function usePendingFocus(busy: boolean) {
  const pendingFocus = useRef<(() => void) | null>(null)
  useEffect(() => {
    if (busy || !pendingFocus.current) return
    const focus = pendingFocus.current
    pendingFocus.current = null
    focus()
  })
  return (focus: () => void) => {
    pendingFocus.current = focus
  }
}

// 저장 버튼 앞: 저장 중이면 로딩 표시, 끝나면 화면 낭독기에만 "저장했습니다."
function SaveStatus({
  saving,
  state,
  label,
}: {
  saving: boolean
  state: SaveState
  /** 로딩 표시를 화면 낭독기에 읽힐 이름. 예: "내부시설 저장 결과" */
  label: string
}) {
  if (saving) return <LoadingSpinner label={label} />
  // "저장했습니다."는 화면에 글자로 보이지 않고 화면 낭독기에만 읽힌다(사용자 결정 2026-11-14:
  // 위쪽 막대에 "+ 추가" 버튼이 있는 화면에서 글자가 끼면 버튼 줄이 깨진다). 실패 문구는 SaveFailure 가 보인다
  if (state.kind === "done")
    return (
      <p role="status" className="sr-only">
        저장했습니다.
      </p>
    )
  return null
}

// 위쪽 막대 아래: 저장 실패 문구
function SaveFailure({ state }: { state: SaveState }) {
  if (state.kind !== "failed") return null
  return (
    <div role="alert">
      <FieldError>{state.message}</FieldError>
    </div>
  )
}

export { SaveFailure, SaveStatus, useContentSave, usePendingFocus }
