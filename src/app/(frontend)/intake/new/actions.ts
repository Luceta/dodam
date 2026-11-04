"use server";

import { redirect } from "next/navigation";

import { getDoctors, getIntakeCopy } from "@/lib/content/queries";
import { createIntakeRequest } from "@/lib/intake/requests";
import { getIntakeIsOpen } from "@/lib/intake/settings";
import {
  validateIntakeForm,
  type IntakeDraft,
  type IntakeFieldErrors,
} from "@/lib/intake/validate";

// 초진 접수 새 글 제출(PRD 13-1, 13-2). Server Action 은 누구나 직접 부를 수 있는 공개 입구라
// 이 함수 안에서 마감 상태·입력을 모두 다시 검사한다. 입력값과 비밀번호는 로그에 남기지 않는다.
// 스팸 방지 수단은 확인 필요 18번이라 아직 없다.

export type NewIntakeState =
  | { status: "idle" }
  | { status: "invalid"; errors: IntakeFieldErrors; draft: IntakeDraft }
  | { status: "closed" }
  | { status: "failed"; draft: IntakeDraft };

export async function submitNewIntake(
  _previous: NewIntakeState,
  form: FormData,
): Promise<NewIntakeState> {
  // 글쓰기 주소를 직접 열거나 직접 제출해도 마감이면 저장하지 않는다
  if (!(await getIntakeIsOpen())) return { status: "closed" };

  const [doctors, copy] = await Promise.all([getDoctors(), getIntakeCopy()]);
  const result = validateIntakeForm(form, {
    mode: "new",
    doctorRooms: doctors.flatMap((doctor) =>
      doctor.roomNumber === undefined ? [] : [doctor.roomNumber],
    ),
    consentVersion: copy.consentVersion,
  });
  if (!result.ok) {
    return { status: "invalid", errors: result.errors, draft: result.draft };
  }

  try {
    await createIntakeRequest(
      { ...result.input, password: result.input.password ?? "" },
      new Date(),
    );
  } catch {
    // 원인은 서버 오류 로그에 남지만 입력값은 담지 않는다(createIntakeRequest 의 오류 문구)
    const { title, name, residentIdFront7, phone, memo } = result.input;
    return {
      status: "failed",
      draft: { title, name, residentIdFront7, phone, memo },
    };
  }
  // 성공(또는 같은 제출이 이미 저장됨)이면 목록으로 간다
  redirect("/intake");
}
