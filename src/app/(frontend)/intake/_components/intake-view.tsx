import { Lock } from "lucide-react";
import { useId } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/site/button";
import { SiteCard } from "@/components/site/card";
import { DialogClose, DialogTitle } from "@/components/site/dialog";
import { FieldError, FormField } from "@/components/site/form-field";
import { Input } from "@/components/site/input";
import { LinkButton } from "@/components/site/link-button";
import { ButtonSpinner } from "@/components/site/loading-spinner";
import { StatusIndicator } from "@/components/site/status-indicator";
import type {
  AuthorIntakeLockedView,
  AuthorIntakeView,
} from "@/lib/intake/types";
import { LOCK_MINUTES, MAX_FAILURES } from "@/lib/intake/policy";
import { formatKstDateTime, toKstDate } from "@/lib/kst";
import { intakeStatusLabel, intakeStatusTone } from "./status";

// 초진 접수 글 비밀번호 확인과 내 글 수정 화면의 머리(PRD 11-1, 와이어프레임 IntakeViewGFix*). 삭제 버튼은 두지 않는다(PRD 13-2).
// 글은 게시판 목록 위 팝업에서 비밀번호를 받고, 맞으면 목록 자리에 내 글 수정 화면이 펼쳐진다
// (사용자 결정 2026-11-14: 페이지 이동 없음, '내 글 보기' 단계 없음, 글은 캐시 없이 열 때마다 비밀번호).

// 비밀번호 확인: 제목·상태만 보이고 작성자·본문은 없다(AuthorIntakeLockedView 에 필드가 없다).
// 비밀글이 아니면 기타 특이사항도 보인다. 이름·주민번호·전화번호와 수정은 어느 쪽이든 비밀번호를 넣어야 한다.
// 실패 횟수·분실 안내·오류 문구는 잠정(확인 필요 12번, 사용자 요청으로 작성 2026-11-06)이다.
// 병원도 비밀번호를 알려 주거나 바꿀 수 없어서(관리자 화면은 읽기 전용) 분실 안내는 전화 확인으로 보낸다.
// 제출은 action 으로 받은 Server Action 이 한다. action 이 없으면(검토 화면) 확인 버튼은 type="button" 이다.
// 잠긴 동안(lockedNotice)은 비밀번호 칸·확인 버튼을 막고 남은 시간을 보인다(사용자 결정 2026-11-14). 막혀 포커스를 받을 수 없으니
// 문구는 늘 있는 알림 영역(aria-live)에 넣어 읽히게 한다. 서버도 그동안의 시도를 계속 막는다(password-check.ts).
// inDialog: 목록 위 팝업 안에서 그린다(제목은 팝업 제목, 닫기 버튼). 아니면 카드로 그린다(검토 화면).
function IntakeLockedView({
  view,
  clinicPhone,
  error,
  lockedNotice,
  action,
  pending = false,
  inDialog = false,
}: {
  view: AuthorIntakeLockedView;
  /** 병원 대표 전화번호(getClinicInfo 의 phone). 분실 안내에 쓴다 */
  clinicPhone: string;
  /** 비밀번호 오류 문구 */
  error?: string;
  /** 잠긴 동안의 안내(남은 시간 포함). 있으면 입력을 막는다 */
  lockedNotice?: string;
  action?: (form: FormData) => void;
  pending?: boolean;
  inDialog?: boolean;
}) {
  const id = `${useId()}-password`;
  const describedBy =
    [error && `${id}-error`, lockedNotice && `${id}-locked`]
      .filter(Boolean)
      .join(" ") || undefined;
  const titleClass = "flex items-center gap-2";
  const titleText = view.isSecret ? (
    <>
      <Lock aria-hidden className="size-5 shrink-0" strokeWidth={1.5} />
      비밀글입니다
    </>
  ) : (
    "작성자 확인"
  );

  const body = (
    <>
      {inDialog ? (
        <DialogTitle className={titleClass}>{titleText}</DialogTitle>
      ) : (
        <h2
          className={`${titleClass} font-heading text-heading text-foreground`}
        >
          {titleText}
        </h2>
      )}
      <p className="mt-2 flex flex-wrap items-center gap-x-3 text-label text-foreground">
        <span className="min-w-0 font-medium wrap-anywhere">{view.title}</span>
        <StatusIndicator tone={intakeStatusTone[view.status]}>
          {intakeStatusLabel[view.status]}
        </StatusIndicator>
      </p>
      {view.isSecret ? null : (
        <dl className="mt-4 text-body">
          <dt className="text-label text-muted-foreground">기타 특이 사항</dt>
          <dd className="mt-1 whitespace-pre-wrap wrap-anywhere text-foreground">
            {view.memo ?? "—"}
          </dd>
        </dl>
      )}
      <p className="mt-3 text-label text-muted-foreground">
        {view.isSecret
          ? null
          : "이름·주민등록번호 앞 7자리·전화번호는 글쓴이만 비밀번호로 볼 수 있습니다. "}
        내 글이면 글을 쓸 때 정한 비밀번호를 넣고 고칠 수 있습니다.{" "}
        {MAX_FAILURES}번 틀리면 {LOCK_MINUTES}분 동안 입력이 막힙니다.
      </p>
      <form aria-label="글 비밀번호 확인" className="mt-4" action={action}>
        <input type="hidden" name="publicId" value={view.publicId} />
        <FormField id={id} label="글 비밀번호" required error={error}>
          {/* 글마다 따로 정한 비밀번호라 저장된 사이트 비밀번호를 채우지 않게 끈다 */}
          <Input
            id={id}
            name="password"
            type="password"
            required
            autoComplete="off"
            disabled={lockedNotice !== undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
          />
        </FormField>
        <div aria-live="polite" className="mt-2">
          {lockedNotice ? (
            <FieldError id={`${id}-locked`}>{lockedNotice}</FieldError>
          ) : null}
        </div>
        <p className="mt-3 text-label text-muted-foreground">
          비밀번호를 잊으셨다면 병원(
          {/* 문장 속 링크라 줄 높이는 그대로 두고, 위아래 여백으로 누르는 영역만 넓힌다 */}
          <a
            href={`tel:${clinicPhone.replaceAll("-", "")}`}
            className="py-3 text-foreground underline underline-offset-4 transition-colors hover:text-main-hover active:text-main-hover"
          >
            {clinicPhone}
          </a>
          )으로 전화해 주세요. 본인 확인 뒤 접수 내용을 확인해 드립니다. 같은
          내용으로 새 글을 다시 쓰지 않으셔도 됩니다(접수는 한 분에 1건).
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {inDialog ? (
            <DialogClose render={<Button type="button" variant="outline" />}>
              닫기
            </DialogClose>
          ) : (
            <LinkButton href="/intake" variant="outline">
              목록
            </LinkButton>
          )}
          {/* 확인하는 동안 버튼에 로딩 표시를 바로 보인다(글쓰기 버튼과 같다) */}
          <Button
            type={action ? "submit" : "button"}
            disabled={pending || lockedNotice !== undefined}
            aria-busy={pending || undefined}
          >
            {pending ? <ButtonSpinner /> : null}
            {pending ? "확인하는 중…" : "확인"}
          </Button>
        </div>
      </form>
    </>
  );
  return inDialog ? body : <SiteCard className="max-w-xl">{body}</SiteCard>;
}

// 병원 답변(사용자 결정 2026-11-14: 직원이 답하면 답변완료). 비밀글이 아니어도 비밀번호를 확인한 작성자에게만 보인다.
function IntakeReplyBox({
  reply,
}: {
  reply: NonNullable<AuthorIntakeView["reply"]>;
}) {
  return (
    <section
      aria-labelledby="intake-reply-title"
      className="mt-6 rounded-lg border border-border bg-muted p-4"
    >
      <h3
        id="intake-reply-title"
        className="text-body font-bold text-foreground"
      >
        병원 답변
      </h3>
      <p className="mt-2 text-body whitespace-pre-wrap wrap-anywhere text-foreground">
        {reply.body}
      </p>
      <p className="mt-2 text-label text-muted-foreground">
        {formatKstDateTime(reply.repliedAt)}
      </p>
    </section>
  );
}

// 내 글 수정 화면의 머리: 제목·처리 상태·작성일, 병원 답변(있을 때). 그 아래에 수정 폼이 온다(intake-author-forms.tsx).
// 수정 일시는 병원이 관리하는 정보라 작성자 화면에는 두지 않고 관리자 상세에서만 보인다. 수정 이력 안내 문구도 두지 않는다
// (사용자 결정 2026-11-14).
function IntakeEditSummary({
  view,
  headingId,
  children,
}: {
  view: AuthorIntakeView;
  /** 수정 화면이 열릴 때 포커스를 받는 제목의 id */
  headingId: string;
  /** 제목 아래 알림(충돌 등) */
  children?: ReactNode;
}) {
  const receivedDate = toKstDate(view.receivedAt);
  return (
    <SiteCard className="max-w-3xl">
      {/* 팝업을 닫고 이 화면을 열면 포커스가 여기로 온다. 누르는 대상이 아니라 포커스 링은 그리지 않는다.
          스크롤로 맞출 때 고정 머리말(64px)에 가리지 않게 위 여백을 둔다 */}
      <h2
        id={headingId}
        tabIndex={-1}
        className="scroll-mt-24 font-heading text-heading text-foreground outline-none"
      >
        내 글 수정
      </h2>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-foreground">
        <span className="min-w-0 font-medium wrap-anywhere">{view.title}</span>
        <StatusIndicator tone={intakeStatusTone[view.status]}>
          {intakeStatusLabel[view.status]} ·{" "}
          <time dateTime={receivedDate}>
            {receivedDate.replaceAll("-", ".")}
          </time>
        </StatusIndicator>
      </p>
      {view.reply ? <IntakeReplyBox reply={view.reply} /> : null}
      {children}
    </SiteCard>
  );
}

export { IntakeEditSummary, IntakeLockedView };
