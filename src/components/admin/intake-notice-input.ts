import { editedAtOf } from "@/lib/content/notices"
import { toKstDate } from "@/lib/kst"

import { isDocId } from "./content-input"

// 초진접수 공지(F021, 어드민 와이어프레임 #intake·#notices)의 화면 값과 입력 검사. 순수 함수만 둔다.
// 쓰기 창의 칸은 와이어프레임대로 제목·내용 둘뿐이다. 화면(미리 검사)과 저장 Server Action(다시 검사)이 같은 함수를 쓴다.

/**
 * 공지 구분. 초진접수 화면의 공지 상자는 "intake", 공지사항 화면(/admin/notices)은 "general" 이다(사용자 요청 2026-12-23).
 * 일반 공지는 홈 "도담 소식" 첫 칸에 먼저 올라가고(lib/content/news.ts), 초진 접수 게시판에는 나오지 않는다
 */
export type NoticeCategory = "intake" | "general"

export function isNoticeCategory(value: unknown): value is NoticeCategory {
  return value === "intake" || value === "general"
}

/** 공지 상자 한 줄. body 는 고치기 창에 채울 평문, dateLabel 은 noticeDateLabel 이 만든 날짜 문구다 */
export type AdminIntakeNotice = {
  id: number
  title: string
  body: string
  dateLabel: string
}

const dotDate = (instant: string) =>
  toKstDate(new Date(instant)).replaceAll("-", ".")

/**
 * 관리 화면 공지 날짜 문구(사용자 결정 2026-12-15). 게시일은 처음 올린 날 그대로 두고 연도까지 적는다: "2025.10.01".
 * 실제로 고쳤으면 수정일을 붙인다: "2025.10.01 · 수정 2026.11.16". "실제로 고쳤다"는 홈페이지 작성일과 같은
 * 규칙(lib/content/notices.ts editedAtOf)이다. 홈페이지는 수정일 하나만 보여 준다(noticeShownAt)
 */
export function noticeDateLabel(dates: {
  publishedAt: string
  createdAt: string | null | undefined
  updatedAt: string | null | undefined
}): string {
  const published = dotDate(dates.publishedAt)
  const edited = editedAtOf(dates)
  return edited ? `${published} · 수정 ${dotDate(edited)}` : published
}

export type NoticeInput = {
  /** 없으면 새 공지 */
  id?: number
  title: string
  body: string
}

export type NoticeField = "title" | "body"

export type ParsedNotice =
  | { ok: true; value: NoticeInput }
  | { ok: false; message: string; field?: NoticeField }

export const NOTICE_TITLE_MAX = 200

export function parseNoticeInput(input: unknown): ParsedNotice {
  if (input == null || typeof input !== "object") {
    return { ok: false, message: "입력값을 확인해 주세요." }
  }
  const raw = input as Record<string, unknown>
  if (raw.id !== undefined && !isDocId(raw.id)) {
    return { ok: false, message: "입력값을 확인해 주세요." }
  }
  const title = typeof raw.title === "string" ? raw.title.trim() : ""
  const body =
    typeof raw.body === "string" ? raw.body.replace(/\r\n?/g, "\n").trim() : ""
  if (title === "") {
    return { ok: false, field: "title", message: "제목을 입력해 주세요." }
  }
  if (title.length > NOTICE_TITLE_MAX) {
    return {
      ok: false,
      field: "title",
      message: `제목은 ${NOTICE_TITLE_MAX}자까지 쓸 수 있습니다.`,
    }
  }
  // 내용은 비워도 된다(제목만 있는 공지, 사용자 요청 2026-12-15). 저장할 때 빈 내용은 null 로 둔다(intake-notice-actions.ts)
  return {
    ok: true,
    value: { ...(raw.id === undefined ? {} : { id: raw.id }), title, body },
  }
}
