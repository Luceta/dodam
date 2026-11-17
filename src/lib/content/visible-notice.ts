import "server-only"

import { connection } from "next/server"

import { isValidNoticeId } from "../ids"
import { isNoticeVisible } from "./notices"
import { getNoticeById } from "./queries"

/**
 * 주소의 id 로 지금 보이는 공지를 찾는다(PRD 13-4·13-5, F012). 없으면 undefined.
 * 형식이 틀린 id·없는 id·초안·게시 전(미래 게시일) 공지는 모두 undefined 다.
 * 공지 상세 페이지(notices/[id]/page.tsx)와 Proxy 가 묻는 확인 주소(notices/[id]/visibility/route.ts)가 같은 판단을 쓴다.
 * 게시일은 요청 시점에 비교해야 해서 connection() 뒤에 현재 시각을 읽는다. 공지 내용은 캐시(getNoticeById)에서 읽는다
 */
export async function findVisibleNotice(id: string) {
  if (!isValidNoticeId(id)) return undefined
  await connection()
  const now = new Date()
  const notice = await getNoticeById(Number(id))
  if (!notice || !isNoticeVisible(notice, now)) return undefined
  return { notice, now }
}
