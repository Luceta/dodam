import "server-only"

import type { Payload, PayloadRequest } from "payload"

import { richTextToPlain } from "@/lib/content/payload-source"

import {
  noticeDateLabel,
  type AdminIntakeNotice,
  type NoticeCategory,
} from "./intake-notice-input"

// 초진접수 화면 공지 상자의 데이터 로드(F021). 뷰(views/intake-list-view.tsx)가 로그인·isActive 를 확인한 뒤 부른다.
// 관리 화면은 방금 올린 공지를 봐야 하므로 캐시하지 않는다. 로그인한 사람의 권한으로 읽는다(overrideAccess: false).
// 넘긴 구분의 공지만, 최근 게시일 순으로 보여 준다(게시판 위 고정 공지와 같은 순서).
// 공지사항 화면(views/content-views.tsx ContentNoticesView)은 "general" 로 부른다(사용자 요청 2026-12-23).

type User = NonNullable<PayloadRequest["user"]>

export async function loadAdminIntakeNotices(
  payload: Payload,
  user: User,
  category: NoticeCategory = "intake",
): Promise<AdminIntakeNotice[]> {
  const { docs } = await payload.find({
    collection: "notices",
    where: { category: { equals: category } },
    sort: ["-publishedAt", "-id"],
    pagination: false,
    depth: 0,
    overrideAccess: false,
    user,
  })
  return (docs as unknown as Record<string, unknown>[]).map((doc) => ({
    id: Number(doc.id),
    title: String(doc.title ?? ""),
    body: richTextToPlain(doc.body),
    // 게시일(연도 포함) + 뒤에 고쳤으면 수정일
    dateLabel: noticeDateLabel({
      publishedAt: String(doc.publishedAt),
      createdAt: typeof doc.createdAt === "string" ? doc.createdAt : null,
      updatedAt: typeof doc.updatedAt === "string" ? doc.updatedAt : null,
    }),
  }))
}
