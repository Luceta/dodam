import type { Metadata } from "next";
import { Suspense } from "react";

import { ContactSection } from "./_components/contact-section";
import { DoctorsSection } from "./_components/doctors-section";
import { FirstVisitSection } from "./_components/first-visit-section";
import { Hero } from "./_components/hero";
import { NewsSection } from "./_components/news-section";
import { ProgramsSection } from "./_components/programs-section";
import { ClinicJsonLd } from "@/components/site/clinic-json-ld";
import { ScheduleSection } from "@/components/site/schedule-section";
import {
  getClinicHours,
  getClinicInfo,
  getHomeHero,
} from "@/lib/content/queries";
import { clinicDescription, pageMetadata } from "@/lib/metadata";

// 홈 J안. 섹션 순서는 PRD 11-1 홈 2~8번이다(머리말·꼬리말은 공통 틀).
// 값은 코드 데이터 조회 함수에서 읽는다. 홈의 진료 상태 표시 자리는 확인 필요 20번이라 만들지 않았다.
// 홈 설명은 레이아웃 기본 설명과 같다(첫 화면 제목 + 주소·진료시간·대표전화). 제목은 레이아웃 기본값(병원명)이다
export async function generateMetadata(): Promise<Metadata> {
  const [clinicInfo, clinicHours, homeHero] = await Promise.all([
    getClinicInfo(),
    getClinicHours(),
    getHomeHero(),
  ]);
  return pageMetadata({
    description: clinicDescription(clinicInfo, clinicHours, homeHero),
    path: "/",
  });
}

export default function Home() {
  return (
    <main id="main" className="flex-1">
      {/* 병원 구조화 데이터(PRD F015). 화면에는 보이지 않는다. 주소를 요청 Host 에서 읽어 Suspense 안에 둔다 */}
      <Suspense fallback={null}>
        <ClinicJsonLd />
      </Suspense>
      <Hero />
      {/* 진료 일정 팝업·접힌 줄(F004). 노출 기간·마감 여부를 요청 시점에 본다 */}
      <Suspense fallback={null}>
        <ScheduleSection mode="home" />
      </Suspense>
      <ProgramsSection />
      <DoctorsSection />
      <FirstVisitSection />
      {/* 도담 소식은 요청 시점 게시일 비교와 블로그 RSS 라 따로 기다린다. 기다리는 동안은 비워 둔다 */}
      <Suspense fallback={null}>
        <NewsSection />
      </Suspense>
      <ContactSection />
    </main>
  );
}
