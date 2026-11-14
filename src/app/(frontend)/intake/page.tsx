import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { Suspense } from "react";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { LoadingSpinner } from "@/components/site/loading-spinner";
import {
  getClinicInfo,
  getDoctors,
  getIntakeCopy,
} from "@/lib/content/queries";
import { readIntakeBoard } from "@/lib/intake/board";
import { upcomingOpenAt } from "@/lib/intake/next-open";
import { renderStamp } from "@/lib/render-stamp";
import { pageMetadata } from "@/lib/metadata";
import { FreshIntakeBoard } from "./_components/fresh-intake-board";
import { IntakeStatusBox, IntakeSteps } from "./_components/intake-guide";

// 설명은 페이지 소개 문장(IntakeHeading)의 첫 문장이다
export const metadata: Metadata = pageMetadata({
  title: "초진 접수",
  description:
    "초진은 이 게시판에 신청 글을 남기면 순서대로 연락드려 예약합니다.",
  path: "/intake",
});

/** 브라우저가 게시판을 기억하는 시간(초) */
const BOARD_STALE_SECONDS = 300;

// 이 화면의 링크는 App Shell 을 미리 받는다(next 문서 route-segment-config/prefetch.md "partial").
// 아래 loadBoard 의 stale 시간과 함께, 이 화면만 브라우저가 기억하게 한다.
export const prefetch = "partial";

// 초진 접수 목록(PRD 11-1, F013). 마감 스위치·접수 글·게시일이 지난 고정 공지를 서버에서 요청마다 읽는다(PRD 13-2, src/lib/intake/board.ts).
// 목록에는 제목·가린 작성자·작성일·상태만 담는다(PRD 13-1). 쪽은 ?page= 로 고른다.
// 제목·안내 4단계·마감 상자·게시판을 한 번에 그린다. 나눠서 그리면 게시판만 늦게 채워져 어색했다(사용자 결정 2026-11-13).
// 브라우저는 이 화면만 5분 동안 기억하고, 다시 들어오면 기억한 화면을 바로 보여 준 뒤 내용만 새로 받는다(fresh-intake-board.tsx).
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

// 요청마다 바뀌는 게시판 내용과 그린 시각을 읽는다.
// "use cache: private" 는 서버에는 저장하지 않고(요청마다 DB 를 읽는다), 그린 결과를 브라우저가 stale 시간 동안 기억하게 한다
// (next 문서 use-cache-private.md "Configuring the client stale time", cacheLife.md "Client cache behavior").
// 글을 쓰거나 고친 뒤에도 기억은 지우지 않는다. 기억한 화면이 뜨자마자 내용을 새로 받기 때문이다(fresh-intake-board.tsx).
async function loadBoard(requested: number) {
  "use cache: private";
  cacheLife({ stale: BOARD_STALE_SECONDS });
  return { board: await readIntakeBoard(requested), renderedAt: Date.now() };
}

async function IntakeContent({
  searchParams,
}: Pick<PageProps<"/intake">, "searchParams">) {
  const requested = pageOf((await searchParams).page);
  const [intakeCopy, clinicInfo, doctors, { board, renderedAt }] =
    await Promise.all([
      getIntakeCopy(),
      getClinicInfo(),
      getDoctors(),
      loadBoard(requested),
    ]);
  // 지난 다음 접수 일시는 상태 상자·마감 안내창에 보이지 않게 요청 시점에 거른다.
  // 이 화면은 미리 받기(prefetch "partial")로 미리 그려질 수 있어, 현재 시각을 쓰기 전에 요청 시점으로 미룬다
  // (next 문서 caching.md "Random values and timestamps": connection() + Suspense)
  await connection();
  const nextOpenAt = upcomingOpenAt(intakeCopy.nextOpenAt, renderStamp());

  // 기억한 화면이 다시 뜨면 FreshIntakeBoard 가 게시판 내용만 새로 받아 바꾼다.
  // 글 비밀번호 팝업·내 글 수정도 이 화면 안에서 한다(사용자 결정 2026-11-14). 수정 폼에 쓰는 공개 문구·의료진만 넘기고,
  // 글 본문은 넘기지 않는다(비밀번호 확인 Server Action 결과로만 받는다)
  return (
    <FreshIntakeBoard
      key={`${requested}:${renderedAt}`}
      page={requested}
      stamp={renderedAt}
      initial={board}
      noticeAuthor={clinicInfo.clinicNames[0]}
      copy={{
        nextOpenAt,
        closedNotice: intakeCopy.closedNotice,
      }}
      formCopy={{
        formNotice: intakeCopy.formNotice,
        consentText: intakeCopy.consentText,
      }}
      doctors={doctors}
      clinicPhone={clinicInfo.phone}
      heading={<IntakeHeading />}
      statusBox={<IntakeStatusBox nextOpenAt={nextOpenAt} />}
      steps={<IntakeSteps />}
    />
  );
}
