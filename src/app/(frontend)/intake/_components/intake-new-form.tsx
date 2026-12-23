"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";

import type { IntakeCopy, StaffMember } from "@/lib/content/types";
import { submitNewIntake, type NewIntakeState } from "../new/actions";
import { IntakeClosedDialog } from "./intake-closed-dialog";
import { IntakeForm } from "./intake-form";
import { useFocusFirstError } from "./use-focus-first-error";

// 새 글 폼(PRD 11-1). 제출은 Server Action 이 받고, 실패하면 같은 화면에 칸마다 오류를 보인다.
// 멱등 키는 서버가 화면을 그릴 때 한 번 만들어 넘긴다. 같은 제출을 두 번 보내도 한 건만 저장된다(PRD 13-2).
// 글을 쓰는 사이 접수가 마감되어 제출이 거절되면 목록의 글쓰기 버튼과 같은 마감 안내창을 띄우고,
// 확인(또는 ESC)으로 닫으면 초진 접수 목록으로 간다(사용자 결정 2026-11-16).
function IntakeNewForm({
  copy,
  doctors,
  submissionKey,
}: {
  copy: Pick<IntakeCopy, "nextOpenAt" | "closedNotice" | "formNotice">;
  doctors: readonly StaffMember[];
  submissionKey: string;
}) {
  const [state, action, pending] = useActionState<NewIntakeState, FormData>(
    submitNewIntake,
    { status: "idle" },
  );
  const boxRef = useFocusFirstError<HTMLDivElement>(state);
  const router = useRouter();
  // 안내창을 닫고 목록으로 가는 동안 창이 다시 열리지 않게 한다
  const [leaving, setLeaving] = useState(false);

  return (
    <div ref={boxRef}>
      <IntakeClosedDialog
        open={state.status === "closed" && !leaving}
        onOpenChange={(open) => {
          if (open) return;
          setLeaving(true);
          router.push("/intake");
        }}
        copy={copy}
      />
      <IntakeForm
        mode="new"
        copy={copy}
        doctors={doctors}
        action={action}
        pending={pending}
        submissionKey={submissionKey}
        errors={state.status === "invalid" ? state.errors : undefined}
        draft={
          state.status === "idle" || state.status === "closed"
            ? undefined
            : state.draft
        }
        formError={
          state.status === "failed"
            ? "신청 글을 저장하지 못했습니다. 잠시 후 다시 시도해 주시고, 계속 안 되면 031-897-5333으로 문의해 주세요."
            : state.status === "limited"
              ? "짧은 시간에 여러 번 신청하셨습니다. 잠시 후 다시 시도해 주시고, 계속 안 되면 031-897-5333으로 문의해 주세요."
              : state.status === "invalid"
                ? state.formError
                : undefined
        }
      />
    </div>
  );
}

export { IntakeNewForm };
