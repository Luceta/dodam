import type { Metadata } from "next";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { intakeCopy } from "@/lib/dummy/intake-copy";
import { IntakeBoard } from "./_components/intake-board";
import { IntakeStatusBox, IntakeSteps } from "./_components/intake-guide";
import {
  intakeItems,
  intakeSettings,
  PAGE_SIZE,
  pinnedIntakeNotices,
} from "./_dummy";

export const metadata: Metadata = { title: "초진 접수" };

// 초진 접수 목록(PRD 11-1, F013). 더미 값으로 1쪽 하나만 그린다.
// 마감 스위치·접수 글 조회·쪽 이동은 Task 014 에서 연결한다(screen-flow 3-2).
export default function Page() {
  const rows = intakeItems.slice(0, PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(intakeItems.length / PAGE_SIZE));

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-6 md:py-10"
    >
      <div
        className={
          intakeSettings.isOpen
            ? undefined
            : "grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end lg:gap-10"
        }
      >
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
        {!intakeSettings.isOpen && (
          <IntakeStatusBox nextOpenAt={intakeCopy.nextOpenAt} />
        )}
      </div>

      <div className="mt-8">
        <IntakeSteps nextOpenAt={intakeCopy.nextOpenAt} />
      </div>

      <div className="mt-10">
        <IntakeBoard
          isOpen={intakeSettings.isOpen}
          copy={intakeCopy}
          pinnedNotices={pinnedIntakeNotices}
          items={rows}
          currentPage={1}
          totalPages={totalPages}
        />
      </div>
    </main>
  );
}
