import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { IntakeUnlockForm } from "@/app/(frontend)/intake/_components/intake-author-forms";
import { IntakePageHeader } from "@/app/(frontend)/intake/_components/intake-page-header";
import { IntakeAuthorView } from "@/app/(frontend)/intake/_components/intake-view";
import { RefreshWhenRemembered } from "@/components/site/refresh-when-remembered";
import { renderStamp } from "@/lib/render-stamp";
import { getClinicInfo, getDoctors } from "@/lib/content/queries";
import { isValidPublicId } from "@/lib/ids";
import { hasViewToken } from "@/lib/intake/access";
import { getAuthorView, getLockedView } from "@/lib/intake/requests";
import { noIndexRobots } from "@/lib/metadata";

// 개인 신청 글이라 검색 결과에 올리지 않는다
export const metadata: Metadata = {
  title: "초진 접수 글 보기",
  robots: noIndexRobots,
};

// 초진 접수 글 보기(PRD 11-1). 주소에는 publicId 만 쓴다. 형식이 틀린 주소는 Proxy 가 첫 요청부터 404 로 보낸다.
// 열람 토큰(비밀번호 확인 뒤 30분, 그 글 하나)이 있으면 2단계(본문), 없으면 1단계(비밀번호 입력)다.
// 글 내용은 요청마다 읽고 캐시하지 않는다. 브라우저가 기억한 화면도 그대로 보여 주지 않고 새로 받는다.
export default function Page({ params }: PageProps<"/intake/[id]">) {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      <IntakePageHeader crumb="글 보기" title="내 글 보기" />
      <div className="mt-6">
        <Suspense fallback={null}>
          <IntakeView params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function IntakeView({
  params,
}: Pick<PageProps<"/intake/[id]">, "params">) {
  await connection();
  const { id } = await params;
  if (!isValidPublicId(id)) notFound();

  if (await hasViewToken(id)) {
    const [view, doctors] = await Promise.all([
      getAuthorView(id),
      getDoctors(),
    ]);
    if (!view) notFound();
    // 브라우저가 기억한 원문은 다시 보여 주지 않는다. 새로 받아 열람 권한을 다시 확인한 뒤 보여 준다
    return (
      <RefreshWhenRemembered
        id="intake-view"
        stamp={renderStamp()}
        hideUntilFresh
      >
        <IntakeAuthorView view={view} doctors={doctors} />
      </RefreshWhenRemembered>
    );
  }
  const [locked, clinicInfo] = await Promise.all([
    getLockedView(id),
    getClinicInfo(),
  ]);
  if (!locked) notFound();
  return (
    <RefreshWhenRemembered
      id="intake-view"
      stamp={renderStamp()}
      hideUntilFresh
    >
      <IntakeUnlockForm view={locked} clinicPhone={clinicInfo.phone} />
    </RefreshWhenRemembered>
  );
}
