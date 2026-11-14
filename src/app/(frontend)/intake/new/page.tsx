import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { LoadingRows } from "@/components/site/loading-rows";
import { RefreshWhenRemembered } from "@/components/site/refresh-when-remembered";
import { renderStamp } from "@/lib/render-stamp";
import { getDoctors, getIntakeCopy } from "@/lib/content/queries";
import { upcomingOpenAt } from "@/lib/intake/next-open";
import { createPublicId } from "@/lib/intake/protect";
import { getIntakeIsOpen } from "@/lib/intake/settings";
import { noIndexRobots } from "@/lib/metadata";
import { IntakeForm } from "../_components/intake-form";
import { IntakeNewForm } from "../_components/intake-new-form";
import { IntakePageHeader } from "../_components/intake-page-header";

// 글쓰기 화면은 검색 결과에 올리지 않는다(초진 접수 목록 /intake 가 대표 주소)
export const metadata: Metadata = {
  title: "초진 접수 글쓰기",
  robots: noIndexRobots,
};

// 초진 접수 글쓰기 — 새 글(PRD 11-1, 13-2). 마감 스위치를 요청마다 읽는다.
// 마감 중에 주소를 직접 열면 항목 없이 마감 안내만 보이고, 직접 제출해도 Server Action 이 다시 막는다.
export default function Page() {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      <IntakePageHeader
        crumb="글쓰기"
        title="초진 접수 글쓰기"
        lead="남겨 주신 순서대로 연락드려 예약을 잡습니다."
      />
      <div className="mt-6">
        {/* 마감 여부를 읽는 동안 빈 화면 대신 폼 자리를 보인다 */}
        <Suspense fallback={<LoadingRows rows={6} label="글쓰기 화면" />}>
          <NewIntake />
        </Suspense>
      </div>
    </main>
  );
}

async function NewIntake() {
  await connection();
  const [savedCopy, doctors, isOpen] = await Promise.all([
    getIntakeCopy(),
    getDoctors(),
    getIntakeIsOpen(),
  ]);
  // 지난 다음 접수 일시는 마감 안내에 보이지 않게 요청 시점에 거른다
  const intakeCopy = {
    ...savedCopy,
    nextOpenAt: upcomingOpenAt(savedCopy.nextOpenAt, renderStamp()),
  };
  // 뒤로 가기로 이 화면이 다시 뜨면 새로 받아 마감 여부와 멱등 키를 새로 한다(같은 키로 두 번 제출되지 않게)
  const refresh = (
    <RefreshWhenRemembered id="intake-new" stamp={renderStamp()} />
  );
  if (!isOpen) {
    return (
      <>
        {refresh}
        <IntakeForm mode="closed" copy={intakeCopy} doctors={doctors} />
      </>
    );
  }
  // 멱등 키는 화면을 그릴 때마다 새로 만든다(publicId 와 같은 128비트 무작위 형식)
  return (
    <>
      {refresh}
      <IntakeNewForm
        copy={intakeCopy}
        doctors={doctors}
        submissionKey={createPublicId()}
      />
    </>
  );
}
