import { Breadcrumb } from "@/components/site/breadcrumb";
import { PhotoGate } from "@/components/site/ready-gate";
import type { StaffMember } from "@/lib/content/types";
import { getClinicInfo } from "@/lib/content/queries";
import {
  CounselingMatrixTable,
  CounselorCareers,
  CounselorProfile,
  CounselorTabs,
  OtherCounselors,
} from "./counselor-detail";

// 상담진 화면 전체(F007, 와이어프레임 상담진 2안 CounselorE2*). 의료진 상세와 같은 틀이다.
// /counselors(첫 선생님)와 /counselors/[id] 가 같이 쓴다. 선택된 선생님은 페이지가 넘겨 준다.
// 위: 제목 + 요일별 상담 일정(모바일은 접기) / 아래: 선생님 탭 → 사진·요일·문의 → 약력 → 다른 선생님.
// 연구소 소개 문장·선생님 소개 문장·상담 시간·예약 방법은 확인 필요 35번, 원문 오타는 33번이다.
export async function CounselorScreen({ member }: { member: StaffMember }) {
  const clinicInfo = await getClinicInfo();
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      {/* 선택된 선생님 사진과 본문을 한 번에 보여 준다 */}
      <PhotoGate
        key={member.id}
        wait={member.photo.src ? 1 : 0}
        label={`${member.name} 선생님`}
      >
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-12">
          <div className="flex flex-col items-start gap-2">
            <Breadcrumb
              items={[
                { label: "상담진", href: "/counselors" },
                { label: `${member.name} 선생님` },
              ]}
            />
            <p className="text-label text-muted-foreground">
              {clinicInfo.clinicNames[1]}
            </p>
            <h1 className="font-heading text-display-2 font-bold text-foreground">
              상담진
            </h1>
          </div>

          {/* 2안: 모바일은 접어 두고(details), 768px 이상은 펼친 상자로 보여 준다 */}
          <details className="rounded-lg border border-border bg-card px-4 py-3.5 md:hidden">
            <summary className="flex min-h-11 cursor-pointer items-center text-body font-bold text-foreground">
              요일별 상담 일정 한눈에 보기
            </summary>
            <div className="pt-2.5">
              <CounselingMatrixTable />
            </div>
          </details>
          <div className="hidden rounded-lg border border-border bg-card px-4 py-3.5 md:block">
            <h2 className="flex min-h-7 items-center text-body font-bold text-foreground">
              요일별 상담 일정 한눈에 보기
            </h2>
            <div className="pt-2.5">
              <CounselingMatrixTable />
            </div>
          </div>
        </section>

        <div className="mt-10 flex flex-col gap-8">
          <CounselorTabs current={member} />
          <div className="flex flex-col gap-10 md:gap-14">
            <CounselorProfile member={member} />
            <CounselorCareers member={member} />
            <OtherCounselors current={member} />
          </div>
        </div>
      </PhotoGate>
    </main>
  );
}
