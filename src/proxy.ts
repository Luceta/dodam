import { NextResponse, type NextRequest } from "next/server";

import { isValidNoticeId, isValidPublicId } from "@/lib/ids";

// 공지 상세의 404 상태 코드를 첫 요청부터 주기 위한 검사(PRD 13-5, F012).
// Cache Components 에서는 공통 틀(정적 셸)이 먼저 흘러 나가 응답이 200 으로 정해진다. 게시일처럼 요청 시점에
// 판단하는 404 는 페이지 렌더 전에 Proxy 에서 해야 한다(next 문서 not-found.md "Status codes").
// 없는 id·형식이 틀린 id·초안·게시 전 공지는 어느 경로와도 맞지 않는 주소로 rewrite 해 global-not-found(404)를 보인다.
// 페이지도 같은 검사를 다시 한다.
//
// Proxy 는 Payload·DB 를 직접 부르지 않는다. Netlify 는 Node.js Proxy 를 엣지 함수 하나로 묶는데, 묶을 파일에
// C++ 애드온(.node, Payload 가 쓰는 sharp)이 있으면 빌드를 멈춘다(OpenNext Netlify 어댑터 src/build/functions/edge.ts,
// Netlify 문서 Next.js "Limitations"). 그래서 공지가 보이는지는 같은 사이트의 서버 함수
// (/notices/{id}/visibility, 공지 상세 페이지와 같은 판단)에 묻는다. Vercel·next start 에서도 같게 돈다.
// 형식이 틀린 id 는 묻지 않고 바로 404 로 보낸다.
// 확인 주소가 답하지 못하면(시간 초과·5xx·배포 보호의 401 등) 막지 않고 페이지로 넘긴다. 페이지가 같은 검사로
// not-found 화면(noindex)을 보이므로 숨길 공지가 보이지는 않고, 그때만 상태 코드가 200 이 된다.
const NOTICE_CHECK_TIMEOUT_MS = 5_000;

async function isNoticeVisibleAt(
  request: NextRequest,
  id: string,
): Promise<boolean | undefined> {
  try {
    // 요청한 주소와 같은 출처에만 묻는다. 쿠키 등 요청 헤더는 넘기지 않는다(공개 공지 판단에 필요 없다)
    const response = await fetch(
      new URL(`/notices/${id}/visibility`, request.nextUrl.origin),
      {
        redirect: "manual",
        signal: AbortSignal.timeout(NOTICE_CHECK_TIMEOUT_MS),
      },
    );
    if (!response.ok) {
      // 본문은 쓰지 않는다. 남겨 두면 연결이 바로 풀리지 않는다
      await response.body?.cancel().catch(() => undefined);
      return undefined;
    }
    const { visible } = (await response.json()) as { visible?: unknown };
    return typeof visible === "boolean" ? visible : undefined;
  } catch {
    return undefined;
  }
}

export async function proxy(request: NextRequest) {
  const [, section, id = ""] = request.nextUrl.pathname.split("/");

  // 초진 접수: /intake/new 는 글쓰기다. 글마다의 주소(/intake/{publicId}, ?view=, /edit)는 없앴다.
  // 글은 게시판 목록 위 비밀번호 팝업에서 열고 같은 자리에서 고친다(사용자 결정 2026-11-14).
  // 즐겨찾기·방문 기록의 예전 주소는 404 대신 목록으로 보낸다. 형식이 틀린 id 는 지금처럼 첫 요청부터 404 다
  if (section === "intake") {
    if (id === "new") return NextResponse.next();
    if (!isValidPublicId(id)) {
      return NextResponse.rewrite(new URL("/_intake-not-found", request.url));
    }
    if (request.method === "GET" || request.method === "HEAD") {
      return NextResponse.redirect(new URL("/intake", request.url));
    }
    return NextResponse.next();
  }

  const visible = isValidNoticeId(id)
    ? await isNoticeVisibleAt(request, id)
    : false;
  if (visible === false) {
    return NextResponse.rewrite(new URL("/_notice-not-found", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/notices/:id", "/intake/:id", "/intake/:id/edit"],
};
