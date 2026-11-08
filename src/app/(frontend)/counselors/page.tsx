import type { Metadata } from "next";

import { getClinicInfo, getCounselors } from "@/lib/content/queries";
import { counselorDescription, pageMetadata } from "@/lib/metadata";
import { CounselorScreen } from "./_components/counselor-screen";

// /counselors: 머리말 "상담진" 진입점. 첫 번째 상담진 화면을 /counselors/[id] 와 같은 컴포넌트로 보여 준다.
// 같은 내용이 두 주소에 생기므로 canonical 을 /counselors/{첫 id} 로 둔다.
async function getFirstCounselor() {
  const [first] = await getCounselors();
  if (!first) throw new Error("상담진 데이터가 비어 있습니다.");
  return first;
}

export async function generateMetadata(): Promise<Metadata> {
  const [firstCounselor, clinicInfo] = await Promise.all([
    getFirstCounselor(),
    getClinicInfo(),
  ]);
  // 내용이 첫 상담진 화면과 같으므로 설명도 그 화면과 같게 둔다
  return pageMetadata({
    title: "상담진",
    description: counselorDescription(firstCounselor, clinicInfo),
    path: `/counselors/${firstCounselor.id}`,
  });
}

export default async function Page() {
  return <CounselorScreen member={await getFirstCounselor()} />;
}
