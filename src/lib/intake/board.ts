import { visibleNotices } from "@/lib/content/notices"
import { getNotices } from "@/lib/content/queries"
import type { Notice } from "@/lib/content/types"
import { listPublicIntakes } from "@/lib/intake/requests"
import { getIntakeIsOpen } from "@/lib/intake/settings"
import type { PublicIntakeListItem } from "@/lib/intake/types"

/** 초진 접수 게시판 한 쪽의 글 수 */
export const INTAKE_PAGE_SIZE = 10

/** 초진 접수 게시판 화면의 캐시 태그. 글을 쓰거나 고치면 만료해 브라우저가 기억한 게시판을 지운다 */
export const INTAKE_BOARD_TAG = "intake:board"

/** 요청마다 바뀌는 게시판 내용. 화면(intake/page.tsx)과 새로 받기(intake/actions.ts)가 같은 모양을 쓴다 */
export type IntakeBoardData = {
  isOpen: boolean
  items: readonly PublicIntakeListItem[]
  currentPage: number
  totalPages: number
  pinnedNotices: readonly Notice[]
}

// 마감 스위치·글 목록·게시일이 지난 고정 공지를 지금 시각으로 읽는다(PRD 13-2). 여기서는 캐시하지 않는다.
// ?page= 가 마지막 쪽보다 크면 마지막 쪽을 돌려준다
export async function readIntakeBoard(
  requested: number,
): Promise<IntakeBoardData> {
  const page = Number.isInteger(requested) && requested >= 1 ? requested : 1
  // 마감 스위치와 글 목록을 동시에 읽는다
  const [isOpen, firstList, notices] = await Promise.all([
    getIntakeIsOpen(),
    listPublicIntakes(page, INTAKE_PAGE_SIZE),
    getNotices(),
  ])
  const list =
    page > firstList.totalPages
      ? await listPublicIntakes(firstList.totalPages, INTAKE_PAGE_SIZE)
      : firstList
  return {
    isOpen,
    items: list.items,
    currentPage: Math.min(page, list.totalPages),
    totalPages: list.totalPages,
    // 게시판 위 고정 공지(구분 "초진접수", 게시일이 지난 것)
    pinnedNotices: visibleNotices(notices, new Date(), "intake").filter(
      (notice) => notice.isPinned,
    ),
  }
}
