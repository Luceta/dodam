import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getCounselors } from "@/lib/content/queries";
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
  const counselor = await findCounselor(id);
  return { title: counselor ? `${counselor.name} 선생님 · 상담진` : "상담진" };
}

export default async function Page({ params }: PageProps<"/counselors/[id]">) {
  const { id } = await params;
  const counselor = await findCounselor(id);
  if (!counselor) notFound();

  return <CounselorScreen member={counselor} />;
}
