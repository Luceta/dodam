"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getDoctors, getIntakeCopy } from "@/lib/content/queries";
import { isValidPublicId } from "@/lib/ids";
import { hasViewToken, verifyIntakePassword } from "@/lib/intake/access";
import { updateIntakeRequest } from "@/lib/intake/requests";
import {
  validateIntakeForm,
  type IntakeDraft,
  type IntakeFieldErrors,
} from "@/lib/intake/validate";

// 초진 접수 글 보기·수정의 Server Action(PRD 13-1, 13-2). 누구나 직접 부를 수 있는 입구라
// 함수 안에서 publicId 형식·비밀번호(또는 열람 토큰)·입력을 모두 다시 검사한다. 입력값·비밀번호는 로그에 남기지 않는다.

/** 접속 IP. 시도 제한 키에 HMAC 으로만 쓴다(원문 저장 없음) */
async function clientIp() {
  const list = (await headers()).get("x-forwarded-for") ?? "";
  return list.split(",")[0]?.trim() || "unknown";
}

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
  | { status: "expired" };

/** 수정 저장: 마감 여부와 관계없다. 열람 토큰(그 글 하나, 30분)을 다시 확인한 뒤 등록과 같은 검증을 한다 */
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
  const saved = await updateIntakeRequest(publicId, result.input, new Date());
  if (!saved) return { status: "expired" };
  redirect(`/intake/${publicId}`);
}
