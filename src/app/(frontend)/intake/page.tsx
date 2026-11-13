import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { LoadingSpinner } from "@/components/site/loading-spinner";
import { RefreshWhenRemembered } from "@/components/site/refresh-when-remembered";
import { visibleNotices } from "@/lib/content/notices";
import {
  getClinicInfo,
  getIntakeCopy,
  getNotices,
} from "@/lib/content/queries";
import { listPublicIntakes } from "@/lib/intake/requests";
import { getIntakeIsOpen } from "@/lib/intake/settings";
import { pageMetadata } from "@/lib/metadata";
import { IntakeBoard } from "./_components/intake-board";
import { IntakeStatusBox, IntakeSteps } from "./_components/intake-guide";

// 설명은 페이지 소개 문장(IntakeHeading)의 첫 문장이다
export const metadata: Metadata = pageMetadata({
  title: "초진 접수",
  description:
    "초진은 이 게시판에 신청 글을 남기면 순서대로 연락드려 예약합니다.",
  path: "/intake",
});

const PAGE_SIZE = 10;

// 초진 접수 목록(PRD 11-1, F013). 마감 스위치·접수 글·게시일이 지난 고정 공지를 요청마다 읽는다(PRD 13-2).
// 목록에는 제목·가린 작성자·작성일·상태만 담는다(PRD 13-1). 쪽은 ?page= 로 고른다.
// 제목·안내 4단계·마감 상자·게시판을 한 번에 그린다. 나눠서 그리면 게시판만 늦게 채워져 어색했다(사용자 결정 2026-11-13).
// 제목·안내 4단계·마감 상자·게시판을 한 경계에서 함께 그리고, 기다리는 동안 로딩 표시를 둔다.
// 마감 스위치와 글 목록은 동시에 읽고, 마감 스위치는 요청마다 한 번만 읽는다(settings.ts).
export default function Page({ searchParams }: PageProps<"/intake">) {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      <Suspense
        fallback={
          <div className="min-h-[70vh] pt-24">
            <LoadingSpinner label="초진 접수" />
          </div>
        }
      >
        <IntakeContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function IntakeHeading() {
  return (
    <div>
      <Breadcrumb items={[{ label: "초진 접수" }]} />
      <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground">
        초진 접수
      </h1>
      <p className="mt-3 text-body text-muted-foreground">
        초진은 이 게시판에 신청 글을 남기면 순서대로 연락드려 예약합니다.
        편안하고 만족스러운 방문이 되시도록 최선을 다하겠습니다.
      </p>
    </div>
  );
}

// ?page= 는 1 이상의 정수만 받는다. 마지막 쪽보다 크면 마지막 쪽을 보인다
function pageOf(value: string | string[] | undefined) {
  const page = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

async function IntakeContent({
  searchParams,
}: Pick<PageProps<"/intake">, "searchParams">) {
  await connection();
  const now = new Date();
  const requested = pageOf((await searchParams).page);
  // 마감 스위치와 글 목록을 동시에 읽는다
  const [intakeCopy, notices, clinicInfo, isOpen, firstList] =
    await Promise.all([
      getIntakeCopy(),
      getNotices(),
      getClinicInfo(),
      getIntakeIsOpen(),
      listPublicIntakes(requested, PAGE_SIZE),
    ]);
  let list = firstList;
  if (requested > list.totalPages) {
    list = await listPublicIntakes(list.totalPages, PAGE_SIZE);
  }
  const current = Math.min(requested, list.totalPages);
  // 게시판 위 고정 공지(구분 "초진접수", 게시일이 지난 것)
  const pinned = visibleNotices(notices, now, "intake").filter(
    (notice) => notice.isPinned,
  );

  return (
    <>
      <RefreshWhenRemembered id="intake" stamp={now.getTime()} />
      {/* 마감일 때만 제목 옆(모바일은 아래)에 접수 상태 상자가 붙는다 */}
      <div
        className={
          isOpen
            ? undefined
            : "grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end lg:gap-10"
        }
      >
        <IntakeHeading />
        {!isOpen && <IntakeStatusBox nextOpenAt={intakeCopy.nextOpenAt} />}
      </div>

      <div className="mt-8">
        <IntakeSteps />
      </div>

      <div className="mt-10">
        <IntakeBoard
          isOpen={isOpen}
          noticeAuthor={clinicInfo.clinicNames[0]}
          copy={intakeCopy}
          pinnedNotices={pinned}
          items={list.items}
          currentPage={current}
          totalPages={list.totalPages}
        />
      </div>
    </>
  );
}
