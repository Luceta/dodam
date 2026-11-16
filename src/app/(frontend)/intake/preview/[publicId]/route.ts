import { NextResponse, type NextRequest } from "next/server";

import { isValidPublicId } from "@/lib/ids";
import { getLockedView } from "@/lib/intake/requests";

// 공개글을 목록에서 펼칠 때 읽는 공개 정보(intake-public-preview.tsx): 제목·상태·희망 의사·기타 특이 사항·병원 답변.
// 이름·생년월일·전화번호는 없다(requests.ts getLockedView). 읽기만 하므로 Server Action 대신 GET 이다
// (2026-11-16 리뷰: 액션은 브라우저가 하나씩 순서대로 보내 비밀번호 확인과 줄을 섰다). 주소는 Proxy 의 /intake/:id 와 겹치지 않는다.
// DB 를 읽으므로 Cache Components 에서도 요청마다 돈다. 브라우저·중간 캐시에도 남기지 않는다. 형식이 틀리거나 없는 글은 404.
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ publicId: string }> },
) {
  const { publicId } = await params;
  if (!isValidPublicId(publicId))
    return new NextResponse(null, { status: 404 });
  const view = await getLockedView(publicId);
  if (!view) return new NextResponse(null, { status: 404 });
  return NextResponse.json(view, { headers: { "Cache-Control": "no-store" } });
}
