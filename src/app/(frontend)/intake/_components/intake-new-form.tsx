"use client";

import { useActionState } from "react";

import type { IntakeCopy, StaffMember } from "@/lib/content/types";
import { submitNewIntake, type NewIntakeState } from "../new/actions";
import { IntakeForm } from "./intake-form";
import { useFocusFirstError } from "./use-focus-first-error";

// 새 글 폼(PRD 11-1). 제출은 Server Action 이 받고, 실패하면 같은 화면에 칸마다 오류를 보인다.
// 멱등 키는 서버가 화면을 그릴 때 한 번 만들어 넘긴다. 같은 제출을 두 번 보내도 한 건만 저장된다(PRD 13-2).
function IntakeNewForm({
  copy,
  doctors,
  submissionKey,
}: {
  copy: Pick<
    IntakeCopy,
    "nextOpenAt" | "closedNotice" | "formNotice" | "consentText"
  >;
  doctors: readonly StaffMember[];
  submissionKey: string;
}) {
  const [state, action, pending] = useActionState<NewIntakeState, FormData>(
    submitNewIntake,
    { status: "idle" },
  );
  const boxRef = useFocusFirstError<HTMLDivElement>(state);

  if (state.status === "closed") {
    return <IntakeForm mode="closed" copy={copy} doctors={doctors} />;
  }

  return (
    <div ref={boxRef}>
      <IntakeForm
        mode="new"
        copy={copy}
        doctors={doctors}
        action={action}
        pending={pending}
        submissionKey={submissionKey}
        errors={state.status === "invalid" ? state.errors : undefined}
        draft={state.status === "idle" ? undefined : state.draft}
        formError={
          state.status === "failed"
            ? "신청 글을 저장하지 못했습니다. 잠시 후 다시 시도해 주시고, 계속 안 되면 031-897-5333으로 문의해 주세요."
            : state.status === "limited"
              ? "짧은 시간에 여러 번 신청하셨습니다. 잠시 후 다시 시도해 주시고, 계속 안 되면 031-897-5333으로 문의해 주세요."
              : undefined
        }
      />
    </div>
  );
}

export { IntakeNewForm };
