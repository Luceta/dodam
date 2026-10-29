import { ContactSection } from "./_components/contact-section";
import { DoctorsSection } from "./_components/doctors-section";
import { FirstVisitSection } from "./_components/first-visit-section";
import { Hero } from "./_components/hero";
import { NewsSection } from "./_components/news-section";
import { ProgramsSection } from "./_components/programs-section";
import { ScheduleLine } from "@/components/site/schedule-line";

// 홈 J안. 섹션 순서는 PRD 11-1 홈 2~8번이다(머리말·꼬리말은 공통 틀).
// 값은 더미(_dummy.ts)이고 진료 상태 표시 자리는 확인 필요 20번이라 만들지 않았다.
export default function Home() {
  return (
    <main id="main" className="flex-1">
      <Hero />
      <ScheduleLine />
      <ProgramsSection />
      <DoctorsSection />
      <FirstVisitSection />
      <NewsSection />
      <ContactSection />
    </main>
  );
}
