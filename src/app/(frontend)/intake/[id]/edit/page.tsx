import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/site/page-skeleton";
import { doctorMembers } from "@/lib/dummy/staff";
import { intakeCopy } from "@/lib/dummy/intake-copy";
import { IntakeForm } from "@/app/(frontend)/intake/_components/intake-form";
import { IntakePageHeader } from "@/app/(frontend)/intake/_components/intake-page-header";
import { authorView } from "@/app/(frontend)/intake/_dummy";

export const metadata: Metadata = { title: "초진 접수 글쓰기" };

// 초진 접수 글쓰기 — 수정 모드(PRD 11-1, 주소는 사용자 결정 2026-11-03). 마감 여부와 관계없이 열린다.
// /intake/[id] 와 같은 Suspense + params 구조다. publicId 검증·notFound()·generateStaticParams,
// 글 비밀번호(또는 토큰) 확인 뒤에만 열리게 하는 것과 저장은 Task 012·014 에서 한다.
export default function Page({ params }: PageProps<"/intake/[id]/edit">) {
  return (
    <Suspense fallback={<PageSkeleton title="초진 접수 글쓰기" />}>
      <IntakeEdit params={params} />
    </Suspense>
  );
}

async function IntakeEdit({
  params,
}: Pick<PageProps<"/intake/[id]/edit">, "params">) {
  const { id } = await params;

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-6 md:py-10"
    >
      <IntakePageHeader crumb="글쓰기" title="초진 접수 글쓰기" />
      <div className="mt-6">
        {/* 화면 확인용으로 주소의 id 와 관계없이 더미 글을 채운다 */}
        <IntakeForm
          mode="edit"
          copy={intakeCopy}
          doctors={doctorMembers}
          values={authorView}
          cancelHref={`/intake/${id}`}
        />
      </div>
    </main>
  );
}
