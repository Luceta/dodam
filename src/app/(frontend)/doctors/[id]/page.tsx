import { notFound } from "next/navigation";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { StaffTabs } from "@/components/site/staff-tabs";
import { doctorMembers } from "@/lib/dummy/staff";
import { doctors } from "../_data";
import { DoctorDetail } from "../_components/doctor-detail";

// /doctors/[id]: 의료진 한 명. id 는 진료실 번호(1~3)다.
// Cache Components 에서는 빈 배열이 빌드 오류이고 dynamicParams 를 쓸 수 없다.
// 목록에 없는 id 는 notFound() 로 처리한다.
export function generateStaticParams() {
  return doctors.map(({ id }) => ({ id }));
}

export default async function Page({ params }: PageProps<"/doctors/[id]">) {
  const { id } = await params;
  const doctor = doctorMembers.find((item) => String(item.roomNumber) === id);
  if (!doctor) notFound();

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-6 md:py-10"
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
    </main>
  );
}
