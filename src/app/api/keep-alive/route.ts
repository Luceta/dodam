import { NextResponse, type NextRequest } from "next/server";

import { logActionError } from "@/lib/action-log";
import { getIntakeIsOpen } from "@/lib/intake/settings";

// Vercel 이 하루 네 번 부르는 주소(vercel.json crons). Supabase 무료 플랜은 7일간 DB 사용이 적으면 정지되므로
// 접수가 없는 기간에도 DB 를 읽어 사용 기록을 남긴다. 정지되지 않는다고 보장하지는 않는다.
// - 접수 열림·마감 값만 읽는다. 캐시하지 않는 값이라 부를 때마다 DB 까지 간다. 환자 정보는 읽지 않고 아무것도 바꾸지 않는다
// - Vercel 은 환경변수 CRON_SECRET 을 Authorization 헤더에 넣어 부른다. 값이 없거나 다르면 DB 를 읽지 않고 401 이다
// - 실패는 숨기지 않는다. 500 이어야 Vercel 로그에서 찾을 수 있다
export async function GET(request: NextRequest) {
  // 헤더를 먼저 읽는다. CRON_SECRET 없이 빌드해도 401 응답이 정적으로 굳지 않고 요청마다 돈다
  const authorization = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  if (!secret || authorization !== `Bearer ${secret}`) {
    return new NextResponse(null, { status: 401 });
  }

  try {
    await getIntakeIsOpen();
  } catch (error) {
    logActionError(undefined, "DB 자동 조회", error);
    return new NextResponse(null, { status: 500 });
  }
  return NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
