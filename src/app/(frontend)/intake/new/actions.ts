"use server";

import { redirect } from "next/navigation";

import { logActionError } from "@/lib/action-log";
import { getDoctors, getIntakeCopy } from "@/lib/content/queries";
import {
  createCounterStore,
  getIntakePayload,
  pruneExpiredCounters,
} from "@/lib/intake/access";
import { clientIp } from "@/lib/intake/client-ip";
import { createIntakeRequest } from "@/lib/intake/requests";
import { closedRoomNumbers } from "@/lib/intake/room-closing";
import { getIntakeIsOpen } from "@/lib/intake/settings";
import { allowSubmit } from "@/lib/intake/submit-limit";
import {
  validateIntakeForm,
  type IntakeDraft,
  type IntakeFieldErrors,
} from "@/lib/intake/validate";

// 초진 접수 새 글 제출(PRD 13-1, 13-2). Server Action 은 누구나 직접 부를 수 있는 공개 입구라
// 이 함수 안에서 마감 상태·입력을 모두 다시 검사한다. 입력값과 비밀번호는 로그에 남기지 않는다.
// 남용 방지(확인 필요 18번 잠정): 사람에게 보이지 않는 함정 칸(HONEYPOT_FIELD)이 차 있으면 저장하지 않고 성공처럼 목록으로 보낸다.
// 칸 이름은 자동 완성이 알아보지 못하는 뜻 없는 이름이다(intake-form.tsx, 사용자 지적 2026-11-14).
// 같은 접속 IP 의 제출은 policy.ts SUBMIT_LIMITS 만큼만 받는다. 입력 검증 뒤(오류를 고쳐 다시 내는 것은 세지 않는다),
// 비밀번호 해싱·DB 저장 전에 센다.

const HONEYPOT_FIELD = "intake_hp";

export type NewIntakeState =
  | { status: "idle" }
  | {
      status: "invalid";
      errors: IntakeFieldErrors;
      /** 칸이 아닌 오류(멱등 키가 틀림 등). 폼 위에 보인다 */
      formError?: string;
      draft: IntakeDraft;
    }
  | { status: "closed" }
  | { status: "limited"; draft: IntakeDraft }
  | { status: "failed"; draft: IntakeDraft };

export async function submitNewIntake(
  _previous: NewIntakeState,
  form: FormData,
): Promise<NewIntakeState> {
  // 글쓰기 주소를 직접 열거나 직접 제출해도 마감이면 저장하지 않는다
  if (!(await getIntakeIsOpen())) return { status: "closed" };
  // 자동 제출 프로그램만 채우는 칸. 저장하지 않고 정상 제출처럼 보낸다
  if (String(form.get(HONEYPOT_FIELD) ?? "") !== "") redirect("/intake");

  const [doctors, copy] = await Promise.all([getDoctors(), getIntakeCopy()]);
  const result = validateIntakeForm(form, {
    mode: "new",
    doctorRooms: doctors.flatMap((doctor) =>
      doctor.roomNumber === undefined ? [] : [doctor.roomNumber],
    ),
    // 진료실별 접수 마감(사용자 결정 2026-12-22). 화면은 마감 진료실을 고르지 못하게 하지만,
    // 마감 직전에 열어 둔 화면이나 직접 만든 요청도 여기서 거절한다
    closedRooms: closedRoomNumbers(doctors),
    consentVersion: copy.consentVersion,
  });
  if (!result.ok) {
    return {
      status: "invalid",
      errors: result.errors,
      formError: result.formError,
      draft: result.draft,
    };
  }

  const { name, residentIdFront7, phone, memo, isSecret } = result.input;
  const payload = await getIntakePayload();
  const now = new Date();
  // 지난 시도 횟수 행 정리(보존 시간은 policy.ts). 제출마다 한 문장이라 따로 예약 작업이 없다
  await pruneExpiredCounters(payload, now);
  if (
    !(await allowSubmit(createCounterStore(payload), await clientIp(), now))
  ) {
    return {
      status: "limited",
      draft: { name, residentIdFront7, phone, memo, isSecret },
    };
  }

  try {
    await createIntakeRequest(
      { ...result.input, password: result.input.password ?? "" },
      new Date(),
    );
  } catch (error) {
    // 원인(오류 종류)만 서버 로그에 남기고 입력값은 담지 않는다
    logActionError(payload, "접수 글 저장", error);
    return {
      status: "failed",
      draft: { name, residentIdFront7, phone, memo, isSecret },
    };
  }
  // 성공(또는 같은 제출이 이미 저장됨)이면 목록으로 간다. 브라우저가 기억한 게시판이 먼저 뜨고,
  // 뜨자마자 내용을 새로 받아(fresh-intake-board.tsx) 방금 쓴 글이 보인다. 기억을 지우지 않아 목록을 다시 기다리지 않는다
  redirect("/intake");
}
