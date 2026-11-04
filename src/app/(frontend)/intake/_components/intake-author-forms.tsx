"use client";

import { useActionState } from "react";

import type { IntakeCopy, StaffMember } from "@/lib/content/types";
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

// 작성자 본인 글의 두 폼(PRD 11-1). 제출은 Server Action 이고, 실패는 같은 화면에 글자로 알린다.
// 틀린 비밀번호와 없는 글은 같은 문구다(PRD 13-1). 문구는 원문이 없어 자리 표시다(확인 필요 12번).

function IntakeUnlockForm({ view }: { view: AuthorIntakeLockedView }) {
  const [state, action, pending] = useActionState<UnlockState, FormData>(
    unlockIntake,
    { status: "idle" },
  );
  const error =
    state.status === "invalid"
      ? "[비밀번호가 맞지 않는다는 안내 — 확인 필요 12번]"
      : state.status === "locked"
        ? "[여러 번 틀려 잠시 막혔다는 안내 — 확인 필요 12번]"
        : undefined;
  return (
    <IntakeLockedView
      view={view}
      action={action}
      pending={pending}
      error={error}
    />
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
  return (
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
          ? "[확인 시간이 지나 다시 비밀번호를 입력해 달라는 안내 — 확인 필요 12번]"
          : state.status === "conflict"
            ? "[다른 곳에서 먼저 수정됨, 글 보기에서 최신 내용을 확인한 뒤 다시 수정 — 확인 필요 30번]"
            : undefined
      }
    />
  );
}

export { IntakeEditForm, IntakeUnlockForm };
