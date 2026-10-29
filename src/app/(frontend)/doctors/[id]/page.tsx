import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/site/page-skeleton";
import { doctors } from "../_data";

// /doctors/[id]: 의료진 한 명. id 는 진료실 번호(1~3)다.
// Cache Components 에서는 빈 배열이 빌드 오류이고 dynamicParams 를 쓸 수 없다.
// 목록에 없는 id 는 notFound() 로 처리한다.
export function generateStaticParams() {
  return doctors.map(({ id }) => ({ id }));
}

export default async function Page({ params }: PageProps<"/doctors/[id]">) {
  const { id } = await params;
  const doctor = doctors.find((item) => item.id === id);
  if (!doctor) notFound();
  return <PageSkeleton title={doctor.label} />;
}
