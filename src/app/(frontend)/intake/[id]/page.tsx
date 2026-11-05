import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/site/page-skeleton";
import { IntakePageHeader } from "@/app/(frontend)/intake/_components/intake-page-header";
import { IntakeLockedView } from "@/app/(frontend)/intake/_components/intake-view";
import { lockedView } from "@/app/(frontend)/intake/_dummy";

export const metadata: Metadata = { title: "초진 접수 글 보기" };

// 초진 접수 글 보기(PRD 11-1). 기본은 1단계(글 비밀번호 입력)다. 2단계는 /dev/screen-states 에서 본다.
// generateStaticParams 에 줄 값이 아직 없다. publicId 검증과 notFound(), 1→2단계 전환은 Task 012·014 에서 한다.
export default function Page({ params }: PageProps<"/intake/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton title="내 글 보기" />}>
      <IntakeView params={params} />
    </Suspense>
  );
}

async function IntakeView({
  params,
}: Pick<PageProps<"/intake/[id]">, "params">) {
  await params;

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-6 md:py-10"
    >
      <IntakePageHeader crumb="글 보기" title="내 글 보기" />
      <div className="mt-6">
        {/* 화면 확인용으로 주소의 id 와 관계없이 더미 글을 그린다 */}
        <IntakeLockedView view={lockedView} />
      </div>
    </main>
  );
}
