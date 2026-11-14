import { isDocId } from "./content-input"

// 초진접수 공지(F021, 어드민 와이어프레임 #intake·#notices)의 화면 값과 입력 검사. 순수 함수만 둔다.
// 쓰기 창의 칸은 와이어프레임대로 제목·내용 둘뿐이다. 화면(미리 검사)과 저장 Server Action(다시 검사)이 같은 함수를 쓴다.

/** 공지 상자 한 줄. body 는 고치기 창에 채울 평문, dateLabel 은 "11/13" 꼴 한국 날짜다 */
export type AdminIntakeNotice = {
  id: number
  title: string
  body: string
  dateLabel: string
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
  if (body === "") {
    return { ok: false, field: "body", message: "내용을 입력해 주세요." }
  }
  return {
    ok: true,
    value: { ...(raw.id === undefined ? {} : { id: raw.id }), title, body },
  }
}
