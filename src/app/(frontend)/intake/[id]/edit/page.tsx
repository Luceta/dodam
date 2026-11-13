import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { RefreshWhenRemembered } from "@/components/site/refresh-when-remembered";
import { renderStamp } from "@/lib/render-stamp";
import { IntakeEditForm } from "@/app/(frontend)/intake/_components/intake-author-forms";
import { IntakePageHeader } from "@/app/(frontend)/intake/_components/intake-page-header";
import { getDoctors, getIntakeCopy } from "@/lib/content/queries";
import { isValidPublicId } from "@/lib/ids";
import { hasViewToken } from "@/lib/intake/access";
import { getAuthorView } from "@/lib/intake/requests";
import { noIndexRobots } from "@/lib/metadata";

// 개인 신청 글 수정 화면이라 검색 결과에 올리지 않는다
export const metadata: Metadata = {
  title: "초진 접수 글쓰기",
  robots: noIndexRobots,
};

// 초진 접수 글쓰기 — 수정 모드(PRD 11-1, 주소는 사용자 결정 2026-11-03). 마감 여부와 관계없이 열린다.
// 열람 토큰이 없으면 글 보기(1단계 비밀번호 입력)로 보낸다. 저장할 때 Server Action 이 토큰을 다시 확인한다.
export default function Page({ params }: PageProps<"/intake/[id]/edit">) {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      <IntakePageHeader crumb="글쓰기" title="초진 접수 글쓰기" />
      <div className="mt-6">
        <Suspense fallback={null}>
          <IntakeEdit params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function IntakeEdit({
  params,
}: Pick<PageProps<"/intake/[id]/edit">, "params">) {
  await connection();
  const { id } = await params;
  if (!isValidPublicId(id)) notFound();
  if (!(await hasViewToken(id))) redirect(`/intake/${id}`);

  const [values, intakeCopy, doctors] = await Promise.all([
    getAuthorView(id),
    getIntakeCopy(),
    getDoctors(),
  ]);
  if (!values) notFound();
  // 브라우저가 기억한 수정 화면(개인정보 포함)은 다시 보여 주지 않고 새로 받은 뒤 보여 준다
  return (
    <RefreshWhenRemembered
      id="intake-edit"
      stamp={renderStamp()}
      hideUntilFresh
    >
      <IntakeEditForm copy={intakeCopy} doctors={doctors} values={values} />
    </RefreshWhenRemembered>
  );
}
