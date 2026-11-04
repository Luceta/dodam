import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Photo } from "@/components/site/photo";
import { getStaffMembers } from "@/lib/content/queries";
import { HomeSection } from "./home-section";

// 의료진: 원장님 카드 3장(F003). 카드 전체가 상세 링크다.
// 배치는 와이어프레임 HomeJFix: 카드는 사진·n진료실·이름 원장 + 화살표·소개. 위쪽 이름 버튼 3개는 사용자 요청으로 뺐다.
// 모바일은 카드가 가로로 스크롤된다(PRD F003). 와이어프레임의 설명 한 줄도 사용자 요청으로 뺐다.
export async function DoctorsSection() {
  const homeDoctors = (await getStaffMembers()).filter(
    (member) => member.kind === "doctor",
  );
  return (
    <>
      <HomeSection id="doctors" title="의료진">
        <ul className="-mx-4 mt-6 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0">
          {homeDoctors.map((doctor) => (
            <li key={doctor.id} className="w-60 shrink-0 snap-start md:w-auto">
              <Link
                href={`/doctors/${doctor.roomNumber}`}
                className="group flex h-full flex-col gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-main-hover active:border-main-hover focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Photo
                  image={doctor.photo}
                  position="top"
                  sizes="(min-width: 768px) 320px, 240px"
                  className="aspect-[4/5] w-full"
                />
                <div className="flex flex-col gap-1">
                  <p className="text-caption text-muted-foreground">
                    {doctor.roomNumber}진료실
                  </p>
                  <h3 className="flex items-center justify-between gap-2 font-heading text-heading font-bold text-foreground">
                    {doctor.name} {doctor.title}
                    <ArrowRight
                      aria-hidden
                      strokeWidth={1.5}
                      className="size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-main-hover"
                    />
                  </h3>
                  <p className="text-label text-muted-foreground">
                    {doctor.summary}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </HomeSection>
    </>
  );
}
