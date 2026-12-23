"use server";

import { connection } from "next/server";

import { logActionError } from "@/lib/action-log";
import { getDoctors, getIntakeCopy } from "@/lib/content/queries";
import { isValidPublicId } from "@/lib/ids";
import {
  getIntakePayload,
  isValidEditGrant,
  issueEditGrant,
  verifyIntakePassword,
} from "@/lib/intake/access";
import { readIntakeBoard, type IntakeBoardData } from "@/lib/intake/board";
import { clientIp } from "@/lib/intake/client-ip";
import {
  deleteOwnIntakeRequest,
  getAuthorView,
  getStoredPreferredDoctor,
  updateIntakeRequest,
} from "@/lib/intake/requests";
import { closedRoomNumbers } from "@/lib/intake/room-closing";
import { getIntakeIsOpen } from "@/lib/intake/settings";
import type { AuthorIntakeView } from "@/lib/intake/types";
import {
  draftFromForm,
  validateIntakeForm,
  type IntakeDraft,
  type IntakeFieldErrors,
} from "@/lib/intake/validate";

// 초진 접수 게시판 화면(/intake)의 Server Action. 누구나 직접 부를 수 있는 입구라 함수 안에서 모두 다시 검사한다.
// 입력값·비밀번호는 로그에 남기지 않는다. 어느 함수도 캐시하지 않는다.

// 글쓰기 버튼을 누른 순간의 접수 열림 여부(PRD 13-2). 목록 화면은 처음 그릴 때의 값을 들고 있어
// 직원이 그 뒤에 스위치를 바꾸면 낡는다. 읽기만 하고 캐시하지 않는다.
export async function checkIntakeOpen(): Promise<boolean> {
  await connection();
  return getIntakeIsOpen();
}

// 게시판 내용만 다시 읽는다(fresh-intake-board.tsx). 브라우저가 기억한 게시판이 다시 떴을 때, 글을 고친 뒤에 부른다.
// 목록 화면과 같은 공개 정보만 돌려준다(PRD 13-1). 재검증 함수를 부르지 않아 브라우저가 기억한 화면은 지우지 않는다.
export async function reloadIntakeBoard(
  requested: number,
): Promise<IntakeBoardData> {
  await connection();
  return readIntakeBoard(requested);
}

// ---------------------------------------------------------------------------
// 글 비밀번호 팝업과 내 글 수정(PRD 11-1, 13-1, 13-2, 사용자 결정 2026-11-14)
// 목록에서 글을 누르면 페이지를 옮기지 않고 비밀번호 팝업이 뜨고, 맞으면 목록 자리에 수정 화면이 펼쳐진다.
// 본문은 비밀번호 확인·수정 저장 결과에만 담는다. 쿠키를 쓰지 않아 화면을 다시 그리지 않고, 결과는 화면 상태로만 남는다.
// ---------------------------------------------------------------------------

export type UnlockResult =
  | { status: "invalid" }
  /** DB·복호화 오류. 폼 안에 안내하고 게시판은 그대로 둔다 */
  | { status: "failed" }
  | {
      status: "locked";
      /** 다시 확인할 수 있는 시각(UTC ISO, 서버 시계) */
      lockedUntil: string;
      /** 그때까지 남은 시간(ms). 화면은 기기 시계가 달라도 맞도록 이 값으로 센다 */
      retryAfterMs: number;
    }
  | { status: "unlocked"; view: AuthorIntakeView; editGrant: string };

/**
 * 글 비밀번호 확인(시도 제한 포함). 맞으면 본문과 수정 저장 권한값(그 글 하나, 30분)을 결과로만 돌려준다.
 * 비밀번호는 맞았는데 글을 읽지 못하면(그 사이 사라짐) 틀린 비밀번호와 같은 답이다(PRD 13-1: 글이 있는지 새지 않게).
 */
export async function unlockIntake(form: FormData): Promise<UnlockResult> {
  try {
    return await unlockIntakeUnsafe(form);
  } catch (error) {
    // 오류가 화면까지 올라가면 게시판 전체가 오류 화면이 되므로(error.tsx) 폼 안 안내로 바꾼다
    logActionError(
      await getIntakePayload().catch(() => undefined),
      "접수 글 비밀번호 확인",
      error,
    );
    return { status: "failed" };
  }
}

async function unlockIntakeUnsafe(form: FormData): Promise<UnlockResult> {
  const publicId = String(form.get("publicId") ?? "");
  const result = await verifyIntakePassword({
    publicId,
    password: String(form.get("password") ?? ""),
    ip: await clientIp(),
  });
  if (!result.ok) {
    return result.reason === "locked"
      ? {
          status: "locked",
          lockedUntil: result.lockedUntil,
          retryAfterMs: Math.max(
            0,
            new Date(result.lockedUntil).getTime() - Date.now(),
          ),
        }
      : { status: "invalid" };
  }
  if (!isValidPublicId(publicId)) return { status: "invalid" };
  const view = await getAuthorView(publicId);
  if (!view) return { status: "invalid" };
  return { status: "unlocked", view, editGrant: issueEditGrant(publicId) };
}

export type EditResult =
  | { status: "invalid"; errors: IntakeFieldErrors; draft: IntakeDraft }
  /** DB·복호화 오류. 쓰던 내용(draft)으로 폼을 다시 채우고 폼 안에 안내한다 */
  | { status: "failed"; draft: IntakeDraft }
  | { status: "expired" }
  | { status: "conflict"; view: AuthorIntakeView }
  /** 저장했다. 화면은 목록으로 돌아가 게시판을 새로 받으므로 본문을 다시 읽어 돌려주지 않는다 */
  | { status: "saved" };

/**
 * 수정 저장: 마감 여부와 관계없다. 수정 저장 권한값(폼 값 editGrant, 그 글 하나, 30분)을 확인한 뒤 등록과 같은 검증을 한다.
 * 권한값이 없거나·다른 글 것이거나·만료·변조면 "expired"다.
 * 폼을 연 뒤 다른 곳(다른 탭)에서 먼저 저장됐으면 덮어쓰지 않고 "conflict"와 최신 본문을 돌려준다(requests.ts updateIntakeRequest).
 */
export async function saveIntakeEdit(form: FormData): Promise<EditResult> {
  try {
    return await saveIntakeEditUnsafe(form);
  } catch (error) {
    logActionError(
      await getIntakePayload().catch(() => undefined),
      "접수 글 수정 저장",
      error,
    );
    return { status: "failed", draft: draftFromForm(form) };
  }
}

async function saveIntakeEditUnsafe(form: FormData): Promise<EditResult> {
  const publicId = String(form.get("publicId") ?? "");
  if (
    !isValidPublicId(publicId) ||
    !isValidEditGrant(String(form.get("editGrant") ?? ""), publicId)
  ) {
    return { status: "expired" };
  }
  const [doctors, copy, storedRoom] = await Promise.all([
    getDoctors(),
    getIntakeCopy(),
    getStoredPreferredDoctor(publicId),
  ]);
  const result = validateIntakeForm(form, {
    mode: "edit",
    doctorRooms: doctors.flatMap((doctor) =>
      doctor.roomNumber === undefined ? [] : [doctor.roomNumber],
    ),
    // 진료실별 접수 마감(사용자 결정 2026-12-22): 마감된 진료실로 새로 바꾸는 것은 막고,
    // 이미 그 진료실로 저장된 글을 그대로 두고 다른 칸만 고치는 것은 받는다
    closedRooms: closedRoomNumbers(doctors),
    keepRoom: storedRoom,
    consentVersion: copy.consentVersion,
  });
  if (!result.ok) {
    return { status: "invalid", errors: result.errors, draft: result.draft };
  }
  const expectedEditCount = Number(form.get("editCount"));
  const saved =
    Number.isInteger(expectedEditCount) && expectedEditCount >= 0
      ? await updateIntakeRequest(
          publicId,
          result.input,
          new Date(),
          expectedEditCount,
        )
      : "conflict";
  if (saved === "missing") return { status: "expired" };
  // 저장했으면 다시 읽지 않는다(커밋 뒤 읽기가 실패해 "저장하지 못했습니다"로 잘못 알리지 않게)
  if (saved === "saved") return { status: "saved" };
  const view = await getAuthorView(publicId);
  if (!view) return { status: "expired" };
  return { status: "conflict", view };
}

/**
 * 작성자 본인 삭제(사용자 요청 2026-11-16: Creatorlink 처럼 작성자도 자기 글을 지운다). 마감 여부와 관계없다.
 * 수정 저장과 같은 권한값(비밀번호 확인 뒤 30분)을 확인한다. 권한값이 없거나·다른 글 것이거나·만료·변조면 "expired",
 * 이미 지워진 글도 "expired"다(없는 글과 틀린 비밀번호를 구분하지 않는 것과 같다). 지우면 되돌릴 수 없다.
 */
export async function deleteOwnIntake(
  form: FormData,
): Promise<
  { status: "deleted" } | { status: "expired" } | { status: "failed" }
> {
  const publicId = String(form.get("publicId") ?? "");
  if (
    !isValidPublicId(publicId) ||
    !isValidEditGrant(String(form.get("editGrant") ?? ""), publicId)
  ) {
    return { status: "expired" };
  }
  try {
    return (await deleteOwnIntakeRequest(publicId))
      ? { status: "deleted" }
      : { status: "expired" };
  } catch (error) {
    // 원본 오류를 다시 던지면 Next 가 통째로 서버 로그에 찍으므로 결과로 돌려준다.
    // 삭제 창(intake-author-forms.tsx)이 받아 "삭제하지 못했습니다"를 보인다
    logActionError(
      await getIntakePayload().catch(() => undefined),
      "접수 글 작성자 삭제",
      error,
    );
    return { status: "failed" };
  }
}
