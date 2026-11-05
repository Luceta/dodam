import type { Metadata } from "next";

import { doctorMembers } from "@/lib/dummy/staff";
import { intakeCopy } from "@/lib/dummy/intake-copy";
import { IntakeForm } from "../_components/intake-form";
import { IntakePageHeader } from "../_components/intake-page-header";
import { intakeSettings } from "../_dummy";

export const metadata: Metadata = { title: "초진 접수 글쓰기" };

// 초진 접수 글쓰기 — 새 글(PRD 11-1). 마감 중에 주소를 직접 열면 항목 없이 마감 안내만 보인다.
// 마감 스위치를 서버에서 읽는 것과 제출 시 마감 재확인은 Task 014.
export default function Page() {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-6 md:py-10"
    >
      <IntakePageHeader
        crumb="글쓰기"
        title="초진 접수 글쓰기"
        lead="남겨 주신 순서대로 연락드려 예약을 잡습니다."
      />
      <div className="mt-6">
        <IntakeForm
          mode={intakeSettings.isOpen ? "new" : "closed"}
          copy={intakeCopy}
          doctors={doctorMembers}
        />
      </div>
    </main>
  );
}
