import type { Metadata } from "next";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { PhotoGate } from "@/components/site/ready-gate";
import { StaffTabs } from "@/components/site/staff-tabs";
import { getDoctors } from "@/lib/content/queries";
import { pageMetadata } from "@/lib/metadata";
import { DoctorCard } from "./_components/doctor-card";

// 설명은 의료진 데이터의 진료실·이름이다. 예: "1진료실 임미정 원장 · 2진료실 …"
export async function generateMetadata(): Promise<Metadata> {
  const doctorMembers = await getDoctors();
  return pageMetadata({
    title: "의료진",
    description: doctorMembers
      .map(
        (doctor) => `${doctor.roomNumber}진료실 ${doctor.name} ${doctor.title}`,
      )
      .join(" · "),
    path: "/doctors",
  });
}

// 의료진 전체 목록. REST 관례대로 /doctors 는 목록, /doctors/[id](직원 id)는 한 명이다.
// 머리말 "의료진" 메뉴는 PRD 11-1 대로 1진료실 원장 상세(/doctors/{그 원장의 직원 id}, nav-items.ts)로 연결한다.
// 목록은 PRD 에 화면 정의가 없어 원장님 카드 3장만 둔다. 선택된 탭이 없어 current 는 비운다.
/** 첫 화면에 보이는 카드 수(768px 이상에서 한 줄 3장). 이 사진들만 먼저 받고 기다린다 */
const FIRST_ROW_CARDS = 3;

export default async function Page() {
  const doctorMembers = await getDoctors();
  const firstRow = doctorMembers.slice(0, FIRST_ROW_CARDS);
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      {/* 첫 줄 카드 사진과 본문을 한 번에 보여 준다 */}
      <PhotoGate
        wait={firstRow.filter((doctor) => doctor.photo.src).length}
        label="의료진"
      >
        <Breadcrumb items={[{ label: "의료진" }]} />
        <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground">
          의료진
        </h1>
        <div className="mt-6">
          <StaffTabs current="" />
        </div>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {doctorMembers.map((doctor, index) => (
            <li key={doctor.id}>
              <DoctorCard doctor={doctor} priority={index < FIRST_ROW_CARDS} />
            </li>
          ))}
        </ul>
      </PhotoGate>
    </main>
  );
}
