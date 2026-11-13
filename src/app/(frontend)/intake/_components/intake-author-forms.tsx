"use client";

import { useActionState } from "react";

import type { IntakeCopy, StaffMember } from "@/lib/content/types";
import {
  LOCK_MINUTES,
  POST_LOCK_MINUTES,
  VIEW_TOKEN_MINUTES,
} from "@/lib/intake/policy";
import type {
  AuthorIntakeLockedView,
  AuthorIntakeView,
} from "@/lib/intake/types";
import {
  saveIntakeEdit,
  unlockIntake,
  type EditState,
  type UnlockState,
} from "../[id]/actions";
import { IntakeForm } from "./intake-form";
import { IntakeLockedView } from "./intake-view";
import { useFocusFirstError } from "./use-focus-first-error";

// 작성자 본인 글의 두 폼(PRD 11-1). 제출은 Server Action 이고, 실패는 같은 화면에 글자로 알린다.
// 틀린 비밀번호와 없는 글은 같은 문구다(PRD 13-1). 문구는 잠정(확인 필요 12번, 사용자 요청으로 작성 2026-11-06)이다.

function IntakeUnlockForm({
  view,
  clinicPhone,
}: {
  view: AuthorIntakeLockedView;
  clinicPhone: string;
}) {
  const [state, action, pending] = useActionState<UnlockState, FormData>(
    unlockIntake,
    { status: "idle" },
  );
  const boxRef = useFocusFirstError<HTMLDivElement>(state);
  const error =
    state.status === "invalid"
      ? "비밀번호가 맞지 않습니다. 확인하고 다시 입력해 주세요."
      : state.status === "locked"
        ? `비밀번호를 여러 번 틀려 잠시 확인을 막았습니다. ${LOCK_MINUTES}분쯤 뒤에 다시 시도해 주세요. 여러 곳에서 계속 틀린 글은 최대 ${POST_LOCK_MINUTES}분까지 막힐 수 있습니다.`
        : undefined;
  return (
    <div ref={boxRef}>
      <IntakeLockedView
        view={view}
        clinicPhone={clinicPhone}
        action={action}
        pending={pending}
        error={error}
      />
    </div>
  );
}

function IntakeEditForm({
  copy,
  doctors,
  values,
}: {
  copy: Pick<
    IntakeCopy,
    "nextOpenAt" | "closedNotice" | "formNotice" | "consentText"
  >;
  doctors: readonly StaffMember[];
  values: AuthorIntakeView;
}) {
  const [state, action, pending] = useActionState<EditState, FormData>(
    saveIntakeEdit,
    { status: "idle" },
  );
  const boxRef = useFocusFirstError<HTMLDivElement>(state);
  return (
    <div ref={boxRef}>
      <IntakeForm
        mode="edit"
        copy={copy}
        doctors={doctors}
        values={values}
        publicId={values.publicId}
        cancelHref={`/intake/${values.publicId}`}
        action={action}
        pending={pending}
        errors={state.status === "invalid" ? state.errors : undefined}
        draft={state.status === "invalid" ? state.draft : undefined}
        formError={
          state.status === "expired"
            ? `비밀번호를 확인한 지 ${VIEW_TOKEN_MINUTES}분이 지나 저장하지 못했습니다. 글 보기에서 비밀번호를 다시 입력한 뒤 수정해 주세요.`
            : state.status === "conflict"
              ? "다른 곳에서 먼저 수정된 글입니다. 글 보기에서 최신 내용을 확인한 뒤 다시 수정해 주세요."
              : undefined
        }
      />
    </div>
  );
}

export { IntakeEditForm, IntakeUnlockForm };
