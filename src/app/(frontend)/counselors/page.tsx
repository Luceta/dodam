import type { Metadata } from "next";

import { counselorMembers } from "@/lib/dummy/staff";
import { CounselorScreen } from "./_components/counselor-screen";

// /counselors: 머리말 "상담진" 진입점. 첫 번째 상담진 화면을 /counselors/[id] 와 같은 컴포넌트로 보여 준다.
// 같은 내용이 두 주소에 생기므로 canonical 을 /counselors/{첫 id} 로 둔다.
const firstCounselor = counselorMembers[0];

export const metadata: Metadata = {
  title: "상담진",
  alternates: { canonical: `/counselors/${firstCounselor.id}` },
};

export default function Page() {
  return <CounselorScreen member={firstCounselor} />;
}
