import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { notFoundMetadata } from "@/components/site/not-found-content";
import { PhotoGate } from "@/components/site/ready-gate";
import { StaffTabs } from "@/components/site/staff-tabs";
import { getDoctors } from "@/lib/content/queries";
import { pageMetadata } from "@/lib/metadata";
import { DoctorDetail } from "../_components/doctor-detail";

// /doctors/[id]: 의료진 한 명. id 는 직원 id 다(상담진 /counselors/[id] 와 같은 기준, 사용자 결정 2026-11-06).
// Cache Components 에서는 빈 배열이 빌드 오류이고 dynamicParams 를 쓸 수 없다.
// 목록에 없는 id 는 notFound() 로 처리한다.
export async function generateStaticParams() {
  return (await getDoctors()).map(({ id }) => ({ id: String(id) }));
}

async function findDoctor(id: string) {
  return (await getDoctors()).find((member) => String(member.id) === id);
}

// 문서 제목은 원장 이름이다. 없는 id 는 404 와 같은 제목을 준다(WCAG 2.4.2).
// (frontend)/not-found.tsx 의 metadata 는 notFound() 로 들어온 404 에 적용되지 않아 여기서 직접 정한다.
export async function generateMetadata({
  params,
}: PageProps<"/doctors/[id]">): Promise<Metadata> {
  const { id } = await params;
  const doctor = await findDoctor(id);
  if (!doctor) return notFoundMetadata;
  // 설명은 진료실·이름 + 한 줄 약력(staff-members.ts summary)이다
  return pageMetadata({
    title: `${doctor.name} 원장`,
    description: `${doctor.roomNumber}진료실 ${doctor.name} ${doctor.title}. ${doctor.summary}`,
    path: `/doctors/${doctor.id}`,
  });
}

export default async function Page({ params }: PageProps<"/doctors/[id]">) {
  const { id } = await params;
  const doctor = await findDoctor(id);
  if (!doctor) notFound();

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      {/* 원장 사진과 본문을 한 번에 보여 준다 */}
      <PhotoGate
        key={doctor.id}
        wait={doctor.photo.src ? 1 : 0}
        label={`${doctor.name} 원장`}
      >
        <Breadcrumb
          items={[
            { label: "의료진", href: "/doctors" },
            { label: `${doctor.name} 원장` },
          ]}
        />
        <div className="mt-4">
          <StaffTabs current={id} />
        </div>
        <DoctorDetail doctor={doctor} />
      </PhotoGate>
    </main>
  );
}
