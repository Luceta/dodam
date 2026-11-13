import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { notFoundMetadata } from "@/components/site/not-found-content";
import { getClinicInfo, getCounselors } from "@/lib/content/queries";
import { counselorDescription, pageMetadata } from "@/lib/metadata";
import { CounselorScreen } from "../_components/counselor-screen";

// /counselors/[id]: 상담진 한 명. id 는 상담진 id(4~6, src/lib/content/data/staff-members.ts)다.
// Cache Components 에서는 빈 배열이 빌드 오류이고 dynamicParams 를 쓸 수 없다.
// 목록에 있는 id 는 빌드 때 프리렌더되고, 없는 id 는 notFound() 로 404 다.
export async function generateStaticParams() {
  return (await getCounselors()).map(({ id }) => ({ id: String(id) }));
}

async function findCounselor(id: string) {
  return (await getCounselors()).find((member) => String(member.id) === id);
}

export async function generateMetadata({
  params,
}: PageProps<"/counselors/[id]">): Promise<Metadata> {
  const { id } = await params;
  const [counselor, clinicInfo] = await Promise.all([
    findCounselor(id),
    getClinicInfo(),
  ]);
  // 없는 id 는 404 와 같은 제목을 준다(WCAG 2.4.2, 의료진 상세와 같다)
  if (!counselor) return notFoundMetadata;
  return pageMetadata({
    title: `${counselor.name} 선생님 · 상담진`,
    description: counselorDescription(counselor, clinicInfo),
    path: `/counselors/${counselor.id}`,
  });
}

export default async function Page({ params }: PageProps<"/counselors/[id]">) {
  const { id } = await params;
  const counselor = await findCounselor(id);
  if (!counselor) notFound();

  return <CounselorScreen member={counselor} />;
}
