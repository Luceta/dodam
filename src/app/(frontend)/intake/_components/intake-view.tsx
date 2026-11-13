import { Lock } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/site/button";
import { SiteCard } from "@/components/site/card";
import { FormField } from "@/components/site/form-field";
import { Input } from "@/components/site/input";
import { LinkButton } from "@/components/site/link-button";
import { StatusIndicator } from "@/components/site/status-indicator";
import type { StaffMember } from "@/lib/content/types";
import type {
  AuthorIntakeLockedView,
  AuthorIntakeView,
} from "@/lib/intake/types";
import { LOCK_MINUTES, MAX_FAILURES } from "@/lib/intake/policy";
import { formatKstDateTime, toKstDate } from "@/lib/kst";
import { doctorLabel } from "@/lib/intake/doctor-label";
import { intakeStatusLabel, intakeStatusTone } from "./status";

// 초진 접수 글 보기(PRD 11-1, 와이어프레임 IntakeViewGFix*). 삭제 버튼은 두지 않는다(PRD 13-2).
// 글 비밀번호 확인(1단계 → 2단계)·실패 제한은 Task 012·014. 여기서는 각 단계를 정적으로 그린다.

// 1단계: 비밀번호 확인 전. 제목·상태만 보이고 작성자·본문은 없다(AuthorIntakeLockedView 에 필드가 없다).
// 비밀글이 아니면 기타 특이사항도 보인다. 이름·주민번호·전화번호와 수정은 어느 쪽이든 비밀번호를 넣어야 한다.
// 실패 횟수·분실 안내·오류 문구는 잠정(확인 필요 12번, 사용자 요청으로 작성 2026-11-06)이다.
// 병원도 비밀번호를 알려 주거나 바꿀 수 없어서(관리자 화면은 읽기 전용) 분실 안내는 전화 확인으로 보낸다.
// 제출은 action 으로 받은 Server Action 이 한다. action 이 없으면(검토 화면) 확인 버튼은 type="button" 이다.
function IntakeLockedView({
  view,
  clinicPhone,
  error,
  action,
  pending = false,
}: {
  view: AuthorIntakeLockedView;
  /** 병원 대표 전화번호(getClinicInfo 의 phone). 분실 안내에 쓴다 */
  clinicPhone: string;
  /** 비밀번호 오류 문구 */
  error?: string;
  action?: (form: FormData) => void;
  pending?: boolean;
}) {
  const id = `${useId()}-password`;

  return (
    <SiteCard className="max-w-xl">
      <h2 className="flex items-center gap-2 font-heading text-heading text-foreground">
        {view.isSecret ? (
          <>
            <Lock aria-hidden className="size-5 shrink-0" strokeWidth={1.5} />
            비밀글입니다
          </>
        ) : (
          "작성자 확인"
        )}
      </h2>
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
        글을 쓸 때 정한 비밀번호를 입력하세요. {MAX_FAILURES}번 틀리면{" "}
        {LOCK_MINUTES}분 동안 입력이 막힙니다.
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
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
          />
        </FormField>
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
          <LinkButton href="/intake" variant="outline">
            목록
          </LinkButton>
          <Button type={action ? "submit" : "button"} disabled={pending}>
            확인
          </Button>
        </div>
      </form>
    </SiteCard>
  );
}

// 2단계: 비밀번호 확인 후. PRD 11-1 항목 순서 그대로다. 작성일은 목록과 같은 날짜, 수정 일시는 시각까지 보인다.
// 답변 내용 표시는 확인 필요 19번이라 자리 표시다.
function IntakeAuthorView({
  view,
  doctors,
}: {
  view: AuthorIntakeView;
  doctors: readonly StaffMember[];
}) {
  const receivedDate = toKstDate(view.receivedAt);
  const rows = [
    { label: "이름", value: view.name },
    { label: "주민등록번호 앞 7자리", value: view.residentIdFront7 },
    { label: "전화번호", value: view.phone },
    {
      label: "희망하는 의사 선생님",
      value: doctorLabel(doctors, view.preferredDoctor),
    },
    { label: "기타 특이 사항", value: view.memo },
    {
      label: "수정 일시",
      value: view.editedAt ? formatKstDateTime(view.editedAt) : undefined,
    },
  ];

  return (
    <SiteCard className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="min-w-0 font-heading text-heading wrap-anywhere text-foreground">
          {view.title}
        </h2>
        <StatusIndicator tone={intakeStatusTone[view.status]}>
          {intakeStatusLabel[view.status]} ·{" "}
          <time dateTime={receivedDate}>
            {receivedDate.replaceAll("-", ".")}
          </time>
        </StatusIndicator>
      </div>
      <dl className="mt-4 text-body">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid gap-1 border-b border-border py-3 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-3"
          >
            <dt className="text-label text-muted-foreground md:text-body">
              {row.label}
            </dt>
            {/* 값이 없는 선택 항목은 빈칸 대신 줄표를 둔다 */}
            <dd className="min-w-0 wrap-anywhere text-foreground">
              {row.value ?? "—"}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-label text-muted-foreground">
        [답변 내용 표시 — 확인 필요 19번]
      </p>
      <p className="mt-2 text-label text-muted-foreground">
        고친 내용은 수정 이력으로 남고 병원에 표시됩니다. 접수가 마감돼도 글은
        지워지지 않고, 계속 보고 고칠 수 있습니다.
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <LinkButton href="/intake" variant="outline">
          목록
        </LinkButton>
        <LinkButton href={`/intake/${view.publicId}/edit`}>수정하기</LinkButton>
      </div>
    </SiteCard>
  );
}

export { IntakeAuthorView, IntakeLockedView };
