"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useId,
  useState,
} from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/site/dialog";
import { FieldError } from "@/components/site/form-field";
import { LoadingSpinner } from "@/components/site/loading-spinner";
import type { IntakeCopy, StaffMember } from "@/lib/content/types";
import type {
  AuthorIntakeLockedView,
  AuthorIntakeView,
  PublicIntakeListItem,
} from "@/lib/intake/types";
import type { IntakeDraft, IntakeFieldErrors } from "@/lib/intake/validate";
import {
  readIntakePreview,
  saveIntakeEdit,
  unlockIntake,
  type EditResult,
  type UnlockResult,
} from "../actions";
import { IntakeForm } from "./intake-form";
import { IntakeEditSummary, IntakeLockedView } from "./intake-view";
import { useFocusFirstError } from "./use-focus-first-error";

// 작성자 본인 글의 비밀번호 팝업과 수정 화면(PRD 11-1, 사용자 결정 2026-11-14).
// 게시판 목록에서 글을 누르면 페이지를 옮기지 않고 목록 위에 비밀번호 팝업이 뜬다(IntakeUnlockDialog).
// 맞으면 팝업이 닫히고 목록 자리에 내 글 수정 화면이 펼쳐진다(IntakeEditPanel). 상태는 fresh-intake-board.tsx 가 든다.
// 본문과 수정 저장 권한값은 비밀번호 확인 Server Action 의 결과로만 받아 화면 상태에만 둔다.
// 쿠키·주소·브라우저 저장소에 남기지 않는다(글은 캐시 없이 열 때마다 비밀번호, 게시판 목록만 예외).
// 틀린 비밀번호와 없는 글은 같은 문구다(PRD 13-1). 문구는 잠정(확인 필요 12번, 사용자 요청으로 작성 2026-11-06)이다.

type EditCopy = Pick<
  IntakeCopy,
  "nextOpenAt" | "closedNotice" | "formNotice" | "consentText"
>;

/** 비밀번호 팝업을 연 글. trigger 는 닫은 뒤 포커스를 돌려줄 목록의 제목 버튼이다 */
type UnlockTarget = { item: PublicIntakeListItem; trigger: HTMLElement };

function IntakeUnlockDialog({
  open,
  target,
  clinicPhone,
  onOpenChange,
  onClosed,
  onUnlocked,
  finalFocus,
}: {
  open: boolean;
  /** 닫히는 동안에도 내용을 그리도록 마지막으로 연 글을 받는다 */
  target: UnlockTarget | null;
  clinicPhone: string;
  onOpenChange: (open: boolean) => void;
  /** 닫기가 끝난 뒤(포커스·스크롤 잠금이 풀린 뒤) */
  onClosed: () => void;
  onUnlocked: (view: AuthorIntakeView, editGrant: string) => void;
  /** 닫은 뒤 포커스를 받을 요소(수정 화면이 열렸으면 그 제목, 아니면 누른 제목 버튼) */
  finalFocus: () => HTMLElement | null;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) onClosed();
      }}
    >
      {/* 좁은 화면에서 안내·입력이 길어지면 창 안에서 스크롤한다(화면 밖으로 넘치지 않게) */}
      <DialogContent
        finalFocus={finalFocus}
        className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto"
      >
        {target ? (
          <UnlockDialogBody
            key={target.item.publicId}
            item={target.item}
            clinicPhone={clinicPhone}
            onUnlocked={onUnlocked}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

// 비밀글이 아니면 기타 특이사항을 보이려고 공개 정보를 한 번 읽는다. 읽는 동안은 로딩 표시만 두고 내용은 한 번에 보인다.
// 비밀글은 목록에 있던 제목·상태만으로 바로 그린다
function UnlockDialogBody({
  item,
  clinicPhone,
  onUnlocked,
}: {
  item: PublicIntakeListItem;
  clinicPhone: string;
  onUnlocked: (view: AuthorIntakeView, editGrant: string) => void;
}) {
  const fromList: AuthorIntakeLockedView = {
    publicId: item.publicId,
    title: item.title,
    status: item.status,
    isSecret: item.isSecret,
  };
  const [preview, setPreview] = useState<AuthorIntakeLockedView | null>();
  useEffect(() => {
    if (item.isSecret) return;
    let alive = true;
    readIntakePreview(item.publicId)
      .then((view) => {
        if (alive) setPreview(view);
      })
      // 못 읽으면 목록의 제목·상태로 그린다(기타 특이사항은 줄표). 비밀번호 확인은 그대로 된다
      .catch(() => {
        if (alive) setPreview(null);
      });
    return () => {
      alive = false;
    };
  }, [item.isSecret, item.publicId]);

  if (!item.isSecret && preview === undefined) {
    return (
      <>
        <DialogTitle>작성자 확인</DialogTitle>
        <LoadingSpinner label="글 정보" className="py-8" />
      </>
    );
  }
  return (
    <IntakeUnlockForm
      view={item.isSecret ? fromList : (preview ?? fromList)}
      clinicPhone={clinicPhone}
      onUnlocked={onUnlocked}
    />
  );
}

type UnlockFormState =
  | { status: "idle" }
  | { status: "invalid" }
  // 잠금: 서버가 알려 준 남은 시간을 받은 순간의 기기 시계에 더해 둔다(기기 시계가 서버와 달라도 남은 시간이 맞다)
  | { status: "locked"; receivedAt: number; retryAt: number };

const MINUTE = 60_000;

function IntakeUnlockForm({
  view,
  clinicPhone,
  onUnlocked,
}: {
  view: AuthorIntakeLockedView;
  clinicPhone: string;
  onUnlocked: (view: AuthorIntakeView, editGrant: string) => void;
}) {
  const [state, action, pending] = useActionState<UnlockFormState, FormData>(
    async (_previous, form) => {
      const result: UnlockResult = await unlockIntake(form);
      if (result.status === "locked") {
        const receivedAt = Date.now();
        return {
          status: "locked",
          receivedAt,
          retryAt: receivedAt + result.retryAfterMs,
        };
      }
      if (result.status === "invalid") return result;
      startTransition(() => onUnlocked(result.view, result.editGrant));
      return { status: "idle" };
    },
    { status: "idle" },
  );
  const boxRef = useFocusFirstError<HTMLDivElement>(state);

  // 잠긴 동안(사용자 결정 2026-11-14) 남은 분을 1분마다 고친다. 분이 바뀌는 순간에 맞춰 다음 갱신을 잡아
  // 풀리는 시각에 바로 다시 입력할 수 있게 한다. 팝업을 닫으면(언마운트) 타이머를 정리한다.
  // 새로 고침하거나 팝업을 다시 열면 이 표시는 사라지지만 서버는 계속 막고, 다시 시도하면 남은 시간을 다시 알려 준다
  const retryAt = state.status === "locked" ? state.retryAt : undefined;
  const [tickedAt, setTickedAt] = useState(0);
  useEffect(() => {
    if (retryAt === undefined) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = (from: number) => {
      const left = retryAt - from;
      if (left <= 0) return;
      timer = setTimeout(
        () => {
          const at = Date.now();
          setTickedAt(at);
          schedule(at);
        },
        left % MINUTE || MINUTE,
      );
    };
    schedule(Date.now());
    return () => clearTimeout(timer);
  }, [retryAt]);
  const leftMs =
    state.status === "locked"
      ? state.retryAt - Math.max(tickedAt, state.receivedAt)
      : 0;
  const lockedNotice =
    leftMs > 0
      ? `비밀번호를 여러 번 틀려 잠시 확인을 막았습니다. ${Math.ceil(leftMs / MINUTE)}분 뒤에 다시 시도할 수 있습니다.`
      : undefined;

  return (
    <div ref={boxRef}>
      <IntakeLockedView
        inDialog
        view={view}
        clinicPhone={clinicPhone}
        action={action}
        pending={pending}
        error={
          state.status === "invalid"
            ? "비밀번호가 맞지 않습니다. 확인하고 다시 입력해 주세요."
            : undefined
        }
        lockedNotice={lockedNotice}
      />
    </div>
  );
}

/** 수정 화면을 연 동안의 상태. 본문과 권한값은 이 안에만 있다 */
type EditSession = {
  view: AuthorIntakeView;
  editGrant: string;
  /** 다른 곳에서 먼저 고쳐 최신 내용으로 다시 채웠음 */
  conflict?: boolean;
};

/** 수정 화면이 끝난 방식. 부르는 쪽이 목록으로 돌아가며 알림을 정한다 */
type EditOutcome =
  | { kind: "saved"; view: AuthorIntakeView }
  | { kind: "cancelled" }
  | { kind: "expired" }
  | { kind: "conflict"; view: AuthorIntakeView };

// 내 글 수정 화면: 위쪽에 제목·처리 상태·병원 답변(있을 때), 아래에 수정 폼(등록과 같은 검증·editCount 충돌 검사).
// headingId 의 제목이 열릴 때 포커스를 받는다(팝업이 닫힌 뒤 finalFocus)
function IntakeEditPanel({
  session,
  copy,
  doctors,
  headingId,
  onOutcome,
}: {
  session: EditSession;
  copy: EditCopy;
  doctors: readonly StaffMember[];
  headingId: string;
  onOutcome: (outcome: EditOutcome) => void;
}) {
  const conflictId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <IntakeEditSummary view={session.view} headingId={headingId}>
        {session.conflict ? (
          <div role="alert" className="mt-4">
            <FieldError id={conflictId}>
              다른 곳에서 먼저 수정된 글입니다. 아래는 최신 내용입니다. 확인한
              뒤 다시 저장해 주세요.
            </FieldError>
          </div>
        ) : null}
      </IntakeEditSummary>
      {/* 충돌로 최신 내용을 받으면 수정 횟수가 바뀌어 폼을 새로 만든다(옛 입력·editCount 가 남지 않게) */}
      <IntakeEditForm
        key={session.view.editCount}
        copy={copy}
        doctors={doctors}
        values={session.view}
        editGrant={session.editGrant}
        onOutcome={onOutcome}
      />
    </section>
  );
}

type EditFormState =
  | { status: "idle" }
  | { status: "invalid"; errors: IntakeFieldErrors; draft: IntakeDraft };

function IntakeEditForm({
  copy,
  doctors,
  values,
  editGrant,
  onOutcome,
}: {
  copy: EditCopy;
  doctors: readonly StaffMember[];
  values: AuthorIntakeView;
  /** 비밀번호 확인 때 받은 수정 저장 권한값. 화면에 그리지 않고 보낼 때만 폼 값에 붙인다 */
  editGrant: string;
  onOutcome: (outcome: EditOutcome) => void;
}) {
  const [state, action, pending] = useActionState<EditFormState, FormData>(
    async (_previous, form) => {
      form.set("editGrant", editGrant);
      const result: EditResult = await saveIntakeEdit(form);
      if (result.status === "invalid") return result;
      startTransition(() =>
        onOutcome(
          result.status === "expired"
            ? { kind: "expired" }
            : { kind: result.status, view: result.view },
        ),
      );
      return { status: "idle" };
    },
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
        onCancel={() => onOutcome({ kind: "cancelled" })}
        action={action}
        pending={pending}
        errors={state.status === "invalid" ? state.errors : undefined}
        draft={state.status === "invalid" ? state.draft : undefined}
      />
    </div>
  );
}

export { IntakeEditPanel, IntakeUnlockDialog };
export type { EditCopy, EditOutcome, EditSession, UnlockTarget };
