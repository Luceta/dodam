import { startTransition, useId, type FormEvent } from "react";

import { Button } from "@/components/site/button";
import { SiteCard } from "@/components/site/card";
import { Checkbox } from "@/components/site/checkbox";
import { FieldError, FormField } from "@/components/site/form-field";
import { Input, Textarea } from "@/components/site/input";
import { LinkButton } from "@/components/site/link-button";
import { ButtonSpinner } from "@/components/site/loading-spinner";
import type { IntakeCopy, StaffMember } from "@/lib/content/types";
import type { AuthorIntakeView } from "@/lib/intake/types";
import { PASSWORD_MIN_LENGTH } from "@/lib/intake/policy";
import {
  INTAKE_TITLE,
  MEMO_MAX_LENGTH,
  type IntakeDraft,
} from "@/lib/intake/validate";
import { formatKstDateTime } from "@/lib/kst";
import { doctorLabelParts } from "@/lib/intake/doctor-label";

type IntakeFormMode = "new" | "edit" | "closed";

/** 칸마다의 오류 문구. 서버 검증(src/lib/intake/validate.ts)이 만든다 */
type IntakeFormErrors = Partial<
  Record<
    | "password"
    | "name"
    | "residentIdFront7"
    | "phone"
    | "preferredDoctor"
    | "memo"
    | "consent",
    string
  >
>;

// 입력칸을 도움말·오류 문구와 잇는다(FormField 가 `${id}-hint`·`${id}-error` 를 만든다)
function describedBy(id: string, hint: boolean, error?: string) {
  const ids = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

// 초진 접수 글쓰기(PRD 11-1, 와이어프레임 IntakeWriteG*). 한 컴포넌트가 세 모드를 그린다.
// - new: 항목 8개 + 취소 / 신청 글 올리기(제목은 "초진 접수 신청" 고정·고칠 수 없음, 비밀글 칸 없음, 사용자 결정 2026-12-22)
// - edit: 기존 내용을 채우고 글 비밀번호 칸 없음, 버튼은 저장(마감 중에도 가능)
// - closed: 새 글 주소를 마감 중에 열었을 때. 항목 없이 마감 안내만
// 제출·검사·마감 재확인은 action 으로 받은 Server Action 이 한다. action 이 없으면(검토 화면) 버튼은 type="button" 이다.
// action 없이 submit 이면 입력값이 주소(GET 쿼리)에 실려 나가므로 그 경우에는 submit 을 쓰지 않는다.
function IntakeForm({
  mode,
  copy,
  doctors,
  values,
  errors = {},
  cancelHref = "/intake",
  onCancel,
  action,
  pending = false,
  submissionKey,
  draft,
  formError,
  publicId,
}: {
  mode: IntakeFormMode;
  copy: Pick<IntakeCopy, "nextOpenAt" | "closedNotice" | "formNotice">;
  doctors: readonly StaffMember[];
  /** 수정 모드에 채울 기존 내용 */
  values?: AuthorIntakeView;
  errors?: IntakeFormErrors;
  cancelHref?: string;
  /** 있으면 취소가 주소 이동 대신 이 함수를 부른다(같은 화면에서 수정할 때) */
  onCancel?: () => void;
  /** Server Action(useActionState 의 action) */
  action?: (form: FormData) => void;
  pending?: boolean;
  /** 중복 제출 방지 멱등 키 */
  submissionKey?: string;
  /** 오류 뒤 다시 채울 입력(비밀번호 제외) */
  draft?: IntakeDraft;
  /** 칸이 아닌 저장 실패 안내 */
  formError?: string;
  /** 수정 모드에서 고칠 글의 publicId */
  publicId?: string;
}) {
  // 검토 페이지에서 폼 여러 벌을 한 화면에 그려도 id 가 겹치지 않게 한다
  const prefix = useId();
  const id = (name: string) => `${prefix}-${name}`;

  if (mode === "closed") {
    return (
      <SiteCard className="max-w-2xl">
        <h2 className="font-heading text-heading text-foreground">
          초진접수가 마감되었습니다
        </h2>
        {/* 다음 접수 일시가 없거나 지났으면 그 줄을 숨긴다(next-open.ts) */}
        {copy.nextOpenAt ? (
          <p className="mt-3 text-body text-foreground">
            다음 초진 접수는 <b>{formatKstDateTime(copy.nextOpenAt)}</b>
            부터입니다.
          </p>
        ) : null}
        <p
          className={
            copy.nextOpenAt
              ? "mt-2 text-label text-muted-foreground"
              : "mt-3 text-body text-foreground"
          }
        >
          {copy.closedNotice}
        </p>
        <div className="mt-6">
          <LinkButton href="/intake" variant="outline">
            목록
          </LinkButton>
        </div>
      </SiteCard>
    );
  }

  const isEdit = mode === "edit";
  // 희망 의사 선택지는 의료진 데이터에서 만든다(PRD 11-1). 값이 없으면 "상관없음"
  // 진료실 줄과 이름 줄을 나눠 받는다: 한 줄 문장이면 폭이 좁을 때 "님"만 다음 줄로 떨어진다
  const doctorOptions: { value: string; room?: string; name: string }[] = [
    ...doctors,
  ]
    .filter((doctor) => doctor.roomNumber !== undefined)
    .sort((a, b) => (a.roomNumber ?? 0) - (b.roomNumber ?? 0))
    .map((doctor) => ({
      value: String(doctor.roomNumber),
      ...doctorLabelParts(doctors, doctor.roomNumber),
    }));
  const selectedDoctor =
    draft?.preferredDoctor ??
    (values?.preferredDoctor !== undefined
      ? String(values.preferredDoctor)
      : "any");
  // 다시 그릴 때 입력을 채운다: 오류 뒤 입력 > 수정 모드 기존 내용
  const initial = (
    field: Exclude<keyof IntakeDraft & keyof AuthorIntakeView, "isSecret">,
  ) => draft?.[field] ?? (values?.[field] as string | undefined);
  // 예전에 주민등록번호 앞 7자리로 받은 글은 고칠 때 앞 6자리(생년월일)만 채운다
  const birthInitial =
    draft?.residentIdFront7 ??
    values?.residentIdFront7?.replace(/\D/g, "").slice(0, 6);
  // 규칙 문구는 잠정(확인 필요 12번, 사용자 요청으로 작성 2026-11-06). 검증은 길이만 본다(validate.ts)
  // <form action> 은 제출이 끝나면 React 가 폼을 초기화한다. 그러면 비밀번호 칸이 비고, 동의 체크는 화면에는
  // 체크로 남지만 실제 보내는 값은 꺼져 오류를 고쳐 다시 올려도 "동의해 주세요"가 반복된다(사용자 제보 2026-12-22).
  // 그래서 자바스크립트가 있으면 직접 보내 초기화를 막는다. action 은 자바스크립트가 없을 때를 위해 그대로 둔다
  function submitWithoutReset(event: FormEvent<HTMLFormElement>) {
    if (!action) return;
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }

  const passwordHint = `내 글을 다시 보거나 고칠 때 씁니다. 회원가입은 없습니다. ${PASSWORD_MIN_LENGTH}자 이상이면 숫자·글자·기호 모두 쓸 수 있습니다.`;

  return (
    <SiteCard className="max-w-3xl">
      <p className="rounded-md bg-secondary p-4 text-label text-foreground">
        {copy.formNotice}
      </p>

      <form
        aria-label={isEdit ? "초진 접수 글 수정" : "초진 접수 글쓰기"}
        className="mt-6 flex flex-col gap-6"
        action={action}
        onSubmit={submitWithoutReset}
        noValidate
      >
        {publicId ? (
          <input type="hidden" name="publicId" value={publicId} />
        ) : null}
        {/* 수정 모드: 열 때의 수정 횟수. 그 사이 다른 곳에서 저장됐으면 서버가 덮어쓰지 않는다 */}
        {isEdit && values ? (
          <input type="hidden" name="editCount" value={values.editCount} />
        ) : null}
        {submissionKey ? (
          <>
            <input type="hidden" name="submissionKey" value={submissionKey} />
            {/* 남용 방지 함정 칸(new/actions.ts HONEYPOT_FIELD): 사람에게는 보이지 않고 읽히지도, 포커스되지도 않는다.
                자동 제출 프로그램이 채우면 저장하지 않는다. 브라우저 자동 완성·비밀번호 관리자가 채우면 실제 글이 조용히 버려지므로
                (사용자 지적 2026-11-14) 뜻 없는 이름을 쓰고, 그리지 않으며(hidden), 자동 완성 도구가 건너뛰는 표시를 붙인다 */}
            <div hidden aria-hidden="true">
              <label>
                이 칸은 비워 두세요
                <input
                  type="text"
                  name="intake_hp"
                  tabIndex={-1}
                  autoComplete="off"
                  data-1p-ignore
                  data-lpignore="true"
                  data-bwignore
                  data-form-type="other"
                  defaultValue=""
                />
              </label>
            </div>
          </>
        ) : null}
        {formError ? (
          <div role="alert">
            <FieldError id={id("form-error")}>{formError}</FieldError>
          </div>
        ) : null}
        {/* 제목은 "초진 접수 신청"으로 고정이고 고칠 수 없다(사용자 결정 2026-12-22).
            보여 주기만 하고 보내지 않는다. 서버도 보낸 값과 관계없이 INTAKE_TITLE 로 저장한다(validate.ts).
            readOnly 는 커서가 들어가 고칠 수 있어 보이므로 disabled 로 둔다. 기본 반투명은 글자가 흐려져 불투명으로 되돌린다 */}
        <FormField id={id("title")} label="제목">
          <Input
            id={id("title")}
            value={INTAKE_TITLE}
            disabled
            className="disabled:text-foreground disabled:opacity-100"
          />
        </FormField>
        {isEdit ? null : (
          <FormField
            id={id("password")}
            label="글 비밀번호"
            required
            hint={passwordHint}
            error={errors.password}
          >
            {/* 새로 정하는 비밀번호라 브라우저가 저장된 사이트 비밀번호를 채우지 않게 한다 */}
            <Input
              id={id("password")}
              name="password"
              type="password"
              required
              autoComplete="new-password"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={describedBy(
                id("password"),
                true,
                errors.password,
              )}
            />
          </FormField>
        )}

        {/* 모바일 한 열, 데스크톱 세 열(와이어프레임). name·tel 은 입력 목적 자동완성(WCAG 1.3.5),
            생년월일(주민등록번호 앞 6자리, 사용자 결정 2026-11-16)은 자동완성을 끈다. 저장 칸 이름은 예전 그대로 residentIdFront7 이다 */}
        <div className="grid gap-6 md:grid-cols-3">
          <FormField id={id("name")} label="이름" required error={errors.name}>
            <Input
              id={id("name")}
              name="name"
              required
              autoComplete="name"
              defaultValue={initial("name")}
              placeholder="이름"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy(id("name"), false, errors.name)}
            />
          </FormField>
          <FormField
            id={id("residentIdFront7")}
            label="생년월일(주민등록번호 앞 6자리)"
            required
            error={errors.residentIdFront7}
          >
            <Input
              id={id("residentIdFront7")}
              name="residentIdFront7"
              required
              autoComplete="off"
              inputMode="numeric"
              defaultValue={birthInitial}
              placeholder="예: 900101"
              aria-invalid={errors.residentIdFront7 ? true : undefined}
              aria-describedby={describedBy(
                id("residentIdFront7"),
                false,
                errors.residentIdFront7,
              )}
            />
          </FormField>
          <FormField
            id={id("phone")}
            label="전화번호"
            required
            error={errors.phone}
          >
            <Input
              id={id("phone")}
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              defaultValue={initial("phone")}
              placeholder="010-0000-0000"
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={describedBy(id("phone"), false, errors.phone)}
            />
          </FormField>
        </div>

        <fieldset className="flex flex-col gap-1">
          <legend className="text-label font-medium text-foreground">
            희망하는 의사 선생님{" "}
            <span className="text-muted-foreground">선택</span>
          </legend>
          <div className="mt-1 grid sm:grid-cols-2 lg:grid-cols-4">
            {[...doctorOptions, { value: "any", name: "상관없음" }].map(
              (option) => (
                <label
                  key={option.value}
                  className="flex min-h-11 items-center gap-3 py-1 text-body text-foreground"
                >
                  <input
                    type="radio"
                    name="preferredDoctor"
                    value={option.value}
                    defaultChecked={
                      (isEdit || Boolean(draft)) &&
                      option.value === selectedDoctor
                    }
                    className="size-5 shrink-0 accent-primary focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {/* 진료실 줄(작고 옅게) 위에 이름 줄. 의료진 카드와 같은 결.
                      label 안이라 접근 가능한 이름은 "1진료실 임미정 원장님"으로 이어 읽힌다 */}
                  <span className="flex min-w-0 flex-col">
                    {option.room ? (
                      <span className="text-label text-muted-foreground">
                        {option.room}
                      </span>
                    ) : null}
                    {/* 이름 계산에서 두 줄이 붙어 읽히지 않게 띄어쓰기를 둔다(flex 안이라 화면엔 영향 없음) */}
                    {option.room ? " " : null}
                    <span>{option.name}</span>
                  </span>
                </label>
              ),
            )}
          </div>
          {errors.preferredDoctor ? (
            <FieldError id={id("preferredDoctor-error")}>
              {errors.preferredDoctor}
            </FieldError>
          ) : null}
        </fieldset>

        <FormField id={id("memo")} label="기타 특이 사항" error={errors.memo}>
          <Textarea
            id={id("memo")}
            name="memo"
            rows={4}
            maxLength={MEMO_MAX_LENGTH}
            defaultValue={initial("memo")}
            placeholder="예: 타원 전원 / 종합심리검사, ADHD 검사 희망 / 인지행동치료 / TMS 치료 등"
            aria-invalid={errors.memo ? true : undefined}
            aria-describedby={describedBy(id("memo"), false, errors.memo)}
          />
        </FormField>

        <div className="flex flex-col gap-1">
          <label className="flex min-h-11 items-center gap-3 text-body text-foreground">
            <Checkbox
              name="consent"
              defaultChecked={isEdit}
              aria-invalid={errors.consent ? true : undefined}
              aria-describedby={
                errors.consent ? id("consent-error") : undefined
              }
            />
            개인정보 수집·이용에 동의합니다
            <span className="text-brand-accent-text" aria-hidden>
              *
            </span>
          </label>
          {errors.consent ? (
            <FieldError id={id("consent-error")}>{errors.consent}</FieldError>
          ) : null}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          {/* 수정 모드는 같은 화면의 글 보기로 돌아간다(onCancel). 새 글은 목록 주소로 간다 */}
          {onCancel ? (
            <Button type="button" variant="outline" onClick={onCancel}>
              취소
            </Button>
          ) : (
            <LinkButton href={cancelHref} variant="outline">
              취소
            </LinkButton>
          )}
          {/* 올리는 동안 버튼에 로딩 표시와 "올리는 중…"을 바로 보인다(개발 서버 첫 제출처럼 몇 초 걸릴 수 있다).
              반응이 없으면 실패한 줄 알고 화면을 떠나 요청이 끊길 수 있다(사용자 지적 2026-11-14) */}
          <Button
            type={action ? "submit" : "button"}
            disabled={pending}
            aria-busy={pending || undefined}
          >
            {pending ? <ButtonSpinner /> : null}
            {pending
              ? isEdit
                ? "저장하는 중…"
                : "올리는 중…"
              : isEdit
                ? "저장"
                : "신청 글 올리기"}
          </Button>
        </div>
      </form>
    </SiteCard>
  );
}

export { IntakeForm };
export type { IntakeFormErrors, IntakeFormMode };
