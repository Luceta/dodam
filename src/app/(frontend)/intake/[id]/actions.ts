"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { getDoctors, getIntakeCopy } from "@/lib/content/queries";
import { isValidPublicId } from "@/lib/ids";
import { hasViewToken, verifyIntakePassword } from "@/lib/intake/access";
import { INTAKE_BOARD_TAG } from "@/lib/intake/board";
import { clientIp } from "@/lib/intake/client-ip";
import { updateIntakeRequest } from "@/lib/intake/requests";
import {
  validateIntakeForm,
  type IntakeDraft,
  type IntakeFieldErrors,
} from "@/lib/intake/validate";

// 초진 접수 글 보기·수정의 Server Action(PRD 13-1, 13-2). 누구나 직접 부를 수 있는 입구라
// 함수 안에서 publicId 형식·비밀번호(또는 열람 토큰)·입력을 모두 다시 검사한다. 입력값·비밀번호는 로그에 남기지 않는다.

export type UnlockState =
  { status: "idle" } | { status: "invalid" } | { status: "locked" };

/** 1단계: 글 비밀번호 확인. 맞으면 열람 토큰 쿠키를 받고 같은 주소의 2단계로 간다 */
export async function unlockIntake(
  _previous: UnlockState,
  form: FormData,
): Promise<UnlockState> {
  const publicId = String(form.get("publicId") ?? "");
  const result = await verifyIntakePassword({
    publicId,
    password: String(form.get("password") ?? ""),
    ip: await clientIp(),
  });
  if (!result.ok) return { status: result.reason };
  redirect(`/intake/${publicId}`);
}

export type EditState =
  | { status: "idle" }
  | { status: "invalid"; errors: IntakeFieldErrors; draft: IntakeDraft }
  | { status: "expired" }
  | { status: "conflict" };

/**
 * 수정 저장: 마감 여부와 관계없다. 열람 토큰(그 글 하나, 30분)을 다시 확인한 뒤 등록과 같은 검증을 한다.
 * 폼을 연 뒤 다른 곳(다른 탭)에서 먼저 저장됐으면 덮어쓰지 않고 "conflict"다(requests.ts updateIntakeRequest).
 */
export async function saveIntakeEdit(
  _previous: EditState,
  form: FormData,
): Promise<EditState> {
  const publicId = String(form.get("publicId") ?? "");
  if (!isValidPublicId(publicId) || !(await hasViewToken(publicId))) {
    return { status: "expired" };
  }
  const [doctors, copy] = await Promise.all([getDoctors(), getIntakeCopy()]);
  const result = validateIntakeForm(form, {
    mode: "edit",
    doctorRooms: doctors.flatMap((doctor) =>
      doctor.roomNumber === undefined ? [] : [doctor.roomNumber],
    ),
    consentVersion: copy.consentVersion,
  });
  if (!result.ok) {
    return { status: "invalid", errors: result.errors, draft: result.draft };
  }
  const expectedEditCount = Number(form.get("editCount"));
  if (!Number.isInteger(expectedEditCount) || expectedEditCount < 0) {
    return { status: "conflict" };
  }
  const saved = await updateIntakeRequest(
    publicId,
    result.input,
    new Date(),
    expectedEditCount,
  );
  if (saved === "missing") return { status: "expired" };
  if (saved === "conflict") return { status: "conflict" };
  // 제목이 바뀌었을 수 있으니 브라우저가 기억해 둔 게시판을 지운다
  updateTag(INTAKE_BOARD_TAG);
  redirect(`/intake/${publicId}`);
}
