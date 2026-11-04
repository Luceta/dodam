import { NextResponse, type NextRequest } from "next/server";

import { notices } from "@/lib/content/data/notices";
import { isNoticeVisible } from "@/lib/content/notices";
import { isValidNoticeId, isValidPublicId } from "@/lib/ids";

// 공지 상세의 404 상태 코드를 첫 요청부터 주기 위한 검사(PRD 13-5, F012).
// Cache Components 에서는 공통 틀(정적 셸)이 먼저 흘러 나가 응답이 200 으로 정해진다. 게시일처럼 요청 시점에
// 판단하는 404 는 페이지 렌더 전에 Proxy 에서 해야 한다(next 문서 not-found.md "Status codes").
// 없는 id·형식이 틀린 id·초안·게시 전 공지는 어느 경로와도 맞지 않는 주소로 rewrite 해 global-not-found(404)를 보인다.
// 페이지도 같은 검사를 다시 한다. 1차 공지는 코드 데이터라 여기서 바로 읽고, 2차 DB 로 옮길 때 이 조회를 바꾼다.
export function proxy(request: NextRequest) {
  const [, section, id = ""] = request.nextUrl.pathname.split("/");

  // 초진 접수 글 주소는 publicId 형식만 본다(글이 있는지는 페이지가 본다). /intake/new 는 글쓰기다
  if (section === "intake") {
    if (id === "new" || isValidPublicId(id)) return NextResponse.next();
    return NextResponse.rewrite(new URL("/_intake-not-found", request.url));
  }

  const notice = isValidNoticeId(id)
    ? notices.find(
        (item) => item.id === Number(id) && item.status === "published",
      )
    : undefined;
  if (notice && isNoticeVisible(notice, new Date())) return NextResponse.next();
  return NextResponse.rewrite(new URL("/_notice-not-found", request.url));
}

export const config = {
  matcher: ["/notices/:id", "/intake/:id", "/intake/:id/edit"],
};
