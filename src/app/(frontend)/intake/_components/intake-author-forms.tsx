"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";

import { Button } from "@/components/site/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/site/dialog";
import { FieldError } from "@/components/site/form-field";
import { ButtonSpinner } from "@/components/site/loading-spinner";
import type { IntakeCopy, StaffMember } from "@/lib/content/types";
import type {
  AuthorIntakeLockedView,
  AuthorIntakeView,
  PublicIntakeListItem,
} from "@/lib/intake/types";
import { upcomingOpenAt } from "@/lib/intake/next-open";
import { LOCK_MINUTES, MAX_FAILURES } from "@/lib/intake/policy";
import type { IntakeDraft, IntakeFieldErrors } from "@/lib/intake/validate";
import { formatKstDateTime } from "@/lib/kst";
import {
  checkIntakeOpen,
  deleteOwnIntake,
  saveIntakeEdit,
  unlockIntake,
  type EditResult,
  type UnlockResult,
} from "../actions";
import { IntakeForm } from "./intake-form";
import { IntakeEditSummary, IntakeLockedView } from "./intake-view";
import { useFocusFirstError } from "./use-focus-first-error";

// 작성자 본인 글의 비밀번호 팝업과 수정 화면(PRD 11-1, 사용자 결정 2026-11-14).
// 게시판 목록에서 비밀글을 누르면 페이지를 옮기지 않고 목록 위에 비밀번호 팝업이 뜬다(IntakeUnlockDialog).
// 공개글은 목록에서 펼쳐 보이고(intake-public-preview.tsx), 펼친 칸의 [수정]·[삭제]를 누르면 같은 팝업이 뜬다(사용자 결정 2026-11-16).
// 맞으면 팝업이 닫히고 목록 자리에 내 글 수정 화면이 펼쳐진다(IntakeEditPanel). 상태는 fresh-intake-board.tsx 가 든다.
// 본문과 수정 저장 권한값은 비밀번호 확인 Server Action 의 결과로만 받아 화면 상태에만 둔다.
// 쿠키·주소·브라우저 저장소에 남기지 않는다(글은 캐시 없이 열 때마다 비밀번호, 게시판 목록만 예외).
// 틀린 비밀번호와 없는 글은 같은 문구다(PRD 13-1). 문구는 잠정(확인 필요 12번, 사용자 요청으로 작성 2026-11-06)이다.
// 수정 화면 머리 카드에서 작성자가 자기 글을 지울 수 있다(사용자 요청 2026-11-16, Creatorlink 와 같다). 지우면 되돌릴 수 없다.

type EditCopy = Pick<
  IntakeCopy,
  "nextOpenAt" | "closedNotice" | "formNotice" | "consentText"
>;

/**
 * 비밀번호 팝업을 연 글. trigger 는 닫은 뒤 포커스를 돌려줄 버튼(목록 제목, 공개글 펼침의 수정·삭제)이다.
 * purpose 는 비밀번호가 맞은 뒤 갈 곳이다: 수정 화면(edit, 기본) 또는 삭제 확인 창(delete, 공개글의 [삭제])
 */
type UnlockTarget = {
  item: PublicIntakeListItem;
  trigger: HTMLElement;
  purpose?: "edit" | "delete";
};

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
      {/* 삭제 확인 창과 같은 너비. 좁은 화면에서 길어지면 창 안에서 스크롤한다(화면 밖으로 넘치지 않게) */}
      <DialogContent
        finalFocus={finalFocus}
        className="max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto"
      >
        {target ? (
          <UnlockDialogBody
            key={target.item.publicId}
            item={target.item}
            purpose={target.purpose}
            clinicPhone={clinicPhone}
            onUnlocked={onUnlocked}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

// 비밀번호 확인 창의 내용: 목록에 있던 제목·상태만으로 바로 그린다. 공개글의 내용은 목록 펼침에서 이미 보인다
// (intake-public-preview.tsx, 사용자 결정 2026-11-16). 공개글은 작성자가 [수정]·[삭제]를 눌렀을 때만 여기로 온다
function UnlockDialogBody({
  item,
  purpose,
  clinicPhone,
  onUnlocked,
}: {
  item: PublicIntakeListItem;
  purpose?: "edit" | "delete";
  clinicPhone: string;
  onUnlocked: (view: AuthorIntakeView, editGrant: string) => void;
}) {
  return (
    <IntakeUnlockForm
      view={{
        publicId: item.publicId,
        title: item.title,
        status: item.status,
        isSecret: item.isSecret,
      }}
      purpose={purpose}
      clinicPhone={clinicPhone}
      onUnlocked={onUnlocked}
    />
  );
}

type UnlockFormState =
  | { status: "idle" }
  | { status: "invalid" }
  | { status: "failed" }
  // 잠금: 서버가 알려 준 남은 시간을 받은 순간의 기기 시계에 더해 둔다(기기 시계가 서버와 달라도 남은 시간이 맞다)
  | { status: "locked"; receivedAt: number; retryAt: number };

const MINUTE = 60_000;

function IntakeUnlockForm({
  view,
  purpose,
  clinicPhone,
  onUnlocked,
}: {
  view: AuthorIntakeLockedView;
  purpose?: "edit" | "delete";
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
      if (result.status === "invalid" || result.status === "failed")
        return result;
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
        purpose={purpose}
        clinicPhone={clinicPhone}
        action={action}
        pending={pending}
        error={
          state.status === "invalid"
            ? `비밀번호가 맞지 않습니다. ${MAX_FAILURES}번 틀리면 ${LOCK_MINUTES}분 동안 입력이 막힙니다.`
            : state.status === "failed"
              ? "확인하지 못했습니다. 잠시 뒤 다시 시도해 주세요."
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
  | { kind: "saved" }
  | { kind: "deleted" }
  | { kind: "deleteExpired" }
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
  intakeOpen,
  onOutcome,
}: {
  session: EditSession;
  copy: EditCopy;
  doctors: readonly StaffMember[];
  headingId: string;
  /** 게시판을 그릴 때의 접수 열림 여부. 삭제 확인 창의 마감 안내에 쓴다(창을 열 때 다시 묻는다) */
  intakeOpen: boolean;
  onOutcome: (outcome: EditOutcome) => void;
}) {
  const conflictId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <IntakeEditSummary
        view={session.view}
        headingId={headingId}
        action={
          <IntakeDeleteOwn
            publicId={session.view.publicId}
            editGrant={session.editGrant}
            intakeOpen={intakeOpen}
            nextOpenAt={copy.nextOpenAt}
            onOutcome={onOutcome}
          />
        }
      >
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

// 작성자 본인 삭제: "내 글 수정" 머리 카드 오른쪽의 버튼(IntakeDeleteOwn)과 가운데 확인 창(IntakeDeleteDialog).
// 공개글은 목록 펼침의 [삭제] → 비밀번호 확인 → 같은 확인 창으로 온다(fresh-intake-board.tsx, 사용자 결정 2026-11-16).
// 버튼은 테두리 버튼이고 hover·누름은 초록(main-hover)이다(사용자 결정 2026-11-16, 테두리 버튼 hover 러스트 규칙의 예외).
// 확인 버튼은 다른 주 버튼과 같은 초록이다.
// 문구는 환자 입장에서 결과(접수 신청 취소·되돌릴 수 없음)를 먼저 말하고, 내용만 바꾸려는 사람이 지우지 않게 고쳐 저장하는 길을 함께 적는다.
// 접수가 마감된 동안에는 다음 접수일까지 다시 신청할 수 없다는 한 줄을 러스트 강조 글자로 더한다(창이 열릴 때 서버에 다시 묻는다).
// 확인 창의 닫는 버튼은 "닫기"다("취소"가 접수 신청 취소와 헷갈리지 않게). 처음 포커스도 닫기다.
// 지우면 목록으로 돌아가 "신청 글을 삭제했습니다"로 포커스가 간다(fresh-intake-board.tsx).
// 비밀번호를 확인한 지 30분이 지났으면 지우지 않고 삭제용 만료 안내로 돌아간다.
const deleteTriggerClass =
  "hover:border-main-hover hover:text-main-hover active:border-main-hover active:text-main-hover";

function IntakeDeleteOwn({
  publicId,
  editGrant,
  intakeOpen,
  nextOpenAt,
  onOutcome,
}: {
  publicId: string;
  editGrant: string;
  intakeOpen: boolean;
  nextOpenAt: IntakeCopy["nextOpenAt"];
  onOutcome: (outcome: EditOutcome) => void;
}) {
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(0);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        aria-haspopup="dialog"
        className={deleteTriggerClass}
        onClick={() => {
          setOpenedAt(Date.now());
          setOpen(true);
        }}
      >
        글 삭제
      </Button>
      <IntakeDeleteDialog
        open={open}
        onOpenChange={setOpen}
        publicId={publicId}
        editGrant={editGrant}
        intakeOpen={intakeOpen}
        nextOpenAt={nextOpenAt}
        onOutcome={onOutcome}
        openedAt={openedAt}
      />
    </>
  );
}

function IntakeDeleteDialog({
  open,
  onOpenChange,
  publicId,
  editGrant,
  intakeOpen,
  nextOpenAt,
  onOutcome,
  finalFocus,
  openedAt,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 창을 연 시각(ms). 지난 접수일을 거르는 기준이다. 여는 쪽이 누르는 순간에 잰다 */
  openedAt: number;
  publicId: string;
  editGrant: string;
  intakeOpen: boolean;
  nextOpenAt: IntakeCopy["nextOpenAt"];
  onOutcome: (outcome: EditOutcome) => void;
  /** 닫은 뒤 포커스를 받을 요소. 없으면 연 버튼으로 돌아간다 */
  finalFocus?: () => HTMLElement | null;
}) {
  const [failed, setFailed] = useState(false);
  const [closed, setClosed] = useState(!intakeOpen);
  const [pending, startDelete] = useTransition();
  const closeRef = useRef<HTMLButtonElement>(null);
  // 지난 접수일은 안내하지 않는다(글쓰기 버튼 안내와 같은 형식)
  const upcoming = upcomingOpenAt(nextOpenAt, openedAt);

  // 창이 열릴 때마다 게시판을 연 뒤 바뀌었을 수 있는 접수 상태를 다시 묻는다(실패하면 그리던 값 그대로)
  useEffect(() => {
    if (!open) return;
    let alive = true;
    checkIntakeOpen()
      .then((isOpen) => {
        if (alive) setClosed(!isOpen);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [open]);

  function handleOpenChange(next: boolean) {
    if (pending) return;
    // 닫을 때 실패 안내를 지워 다음에 열 때 남지 않게 한다
    if (!next) setFailed(false);
    onOpenChange(next);
  }

  function confirm() {
    setFailed(false);
    startDelete(async () => {
      const form = new FormData();
      form.set("publicId", publicId);
      form.set("editGrant", editGrant);
      const result = await deleteOwnIntake(form).catch(() => null);
      if (!result || result.status === "failed") {
        setFailed(true);
        return;
      }
      onOpenChange(false);
      onOutcome(
        result.status === "deleted"
          ? { kind: "deleted" }
          : { kind: "deleteExpired" },
      );
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-md"
        initialFocus={closeRef}
        finalFocus={finalFocus}
      >
        <DialogTitle>이 신청 글을 삭제할까요?</DialogTitle>
        <DialogDescription>
          삭제하면 초진 접수 신청이 취소되고, 적어 주신 내용은 되돌릴 수
          없습니다.
        </DialogDescription>
        {closed ? (
          <p className="mt-2 text-label font-semibold text-brand-accent-text">
            지금은 접수 기간이 아니라서, 삭제하면{" "}
            {upcoming
              ? `다음 접수일(${formatKstDateTime(upcoming)})`
              : "다음 접수일"}
            까지 다시 신청할 수 없습니다.
          </p>
        ) : null}
        <p className="mt-2 text-label text-muted-foreground">
          내용만 바꾸려면 삭제하지 말고 글을 고쳐 저장해 주세요.
        </p>
        {failed ? (
          <div role="alert" className="mt-3">
            <FieldError>
              삭제하지 못했습니다. 잠시 뒤 다시 시도해 주세요.
            </FieldError>
          </div>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <DialogClose
            render={
              <Button
                ref={closeRef}
                type="button"
                variant="outline"
                disabled={pending}
              />
            }
          >
            닫기
          </DialogClose>
          <Button type="button" disabled={pending} onClick={confirm}>
            {pending ? <ButtonSpinner /> : null}
            삭제하기
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type EditFormState =
  | { status: "idle" }
  | { status: "failed"; draft: IntakeDraft }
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
      if (result.status === "invalid" || result.status === "failed")
        return result;
      startTransition(() =>
        onOutcome(
          result.status === "expired"
            ? { kind: "expired" }
            : result.status === "saved"
              ? { kind: "saved" }
              : { kind: "conflict", view: result.view },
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
        draft={state.status === "idle" ? undefined : state.draft}
        formError={
          state.status === "failed"
            ? "저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요."
            : undefined
        }
      />
    </div>
  );
}

export { IntakeDeleteDialog, IntakeEditPanel, IntakeUnlockDialog };
export type { EditCopy, EditOutcome, EditSession, UnlockTarget };
