import type { Metadata } from "next";
import { Phone } from "lucide-react";
import { Suspense } from "react";
import { preconnect, preload } from "react-dom";

import { getContactLinks } from "@/components/site/contact-links";
import { Breadcrumb } from "@/components/site/breadcrumb";
import { AnchorButton } from "@/components/site/link-button";
import { PhotoPlaceholder } from "@/components/site/photo-placeholder";
import { ReadyGate } from "@/components/site/ready-gate";
import { ScheduleSection } from "@/components/site/schedule-section";
import {
  scheduleWeekdays,
  WeeklyScheduleCell,
} from "@/components/site/weekly-schedule-cell";
import { hoursSummaryLine, hoursTable } from "@/lib/content/hours";
import {
  getClinicHours,
  getClinicInfo,
  getDoctors,
} from "@/lib/content/queries";
import { pageMetadata } from "@/lib/metadata";
import { CopyAddressButton } from "./_components/copy-address-button";
import { NaverMap } from "./_components/naver-map";
import { naverMapsScriptUrl } from "./_components/naver-map-urls";

// 네이버 지도 Client ID(ncpKeyId). 서버 컴포넌트가 읽어 지도에 넘기므로 NEXT_PUBLIC_ 접두사가 없다
// (Vercel 에는 Config 로 등록, 사용자 결정 2026-11-07). 값은 지도 스크립트 주소에 실려 브라우저에 보이는 공개 값이다.
// 페이지를 만들 때 값이 들어간다. 없으면 지도 자리 표시 면만 보인다
const naverMapKeyId = process.env.NAVER_MAP_KEY ?? "";

// 설명은 주소·교통·진료시간(코드 데이터)이다
export async function generateMetadata(): Promise<Metadata> {
  const [clinicInfo, clinicHours] = await Promise.all([
    getClinicInfo(),
    getClinicHours(),
  ]);
  return pageMetadata({
    title: "오시는 길",
    description: `${clinicInfo.address} · ${clinicInfo.transit} · ${hoursSummaryLine(clinicHours)}`,
    path: "/location",
  });
}

function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="font-heading text-heading font-bold text-foreground">
      {children}
    </h2>
  );
}

// 오시는 길(F011). 원장님별 진료 요일 표는 모든 열을 가운데 정렬한다(진료실 열 포함, 사용자 요청 2026-11-05).
// 지도 표시 방식은 확인 필요 35번, 주소 표기는 34번, 진료 요일 값은 24번이다.
// 지도 앱 링크 버튼과 "Tel." 줄은 두지 않는다(사용자 결정 2026-11-05, 전화번호는 전화하기 버튼과 같은 정보).
// 이번 달 진료 일정 한 줄의 "일정 보기"는 진료 일정 팝업을 연다(Task 013, 노출 중인 팝업이 있을 때만).
/** 지도를 기다리는 최대 시간(ms). NaverMap 의 TILES_TIMEOUT_MS 와 같다 */
const MAP_GATE_TIMEOUT_MS = 3000;

export default async function Page() {
  const [clinicInfo, clinicHours, doctorMembers] = await Promise.all([
    getClinicInfo(),
    getClinicHours(),
    getDoctors(),
  ]);
  const { phoneLink } = getContactLinks(clinicInfo);

  // 지도 빨리 띄우기: 지도 스크립트를 페이지와 함께 미리 받고, 지도 타일·스타일 서버와는 미리 연결해 둔다.
  // 좌표는 clinic-info 데이터에 있어 브라우저에서 주소 검색을 하지 않는다(참고 사이트와 같은 방식, 2026-11-12)
  if (naverMapKeyId) {
    preload(naverMapsScriptUrl(naverMapKeyId), { as: "script" });
    preconnect("https://nrbe.pstatic.net");
    preconnect("https://ssl.pstatic.net");
  }
  const transit = clinicInfo.transit.split(" / ");

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      {/* 지도와 본문을 한 번에 보여 준다(지도 키가 없으면 기다리지 않는다) */}
      <ReadyGate
        wait={naverMapKeyId ? 1 : 0}
        timeoutMs={MAP_GATE_TIMEOUT_MS}
        label="오시는 길"
        hideOnFirstLoad
      >
        <Breadcrumb items={[{ label: "오시는 길" }]} />
        <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground">
          오시는 길
        </h1>

        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-12">
          <section aria-labelledby="loc-map" className="flex flex-col gap-4">
            <h2 id="loc-map" className="sr-only">
              지도와 주소
            </h2>
            {/* 네이버 지도 키가 있으면 지도를, 없으면 자리 표시 면을 그린다(지도 표시 방식: 사용자 결정, 네이버 지도 API) */}
            {naverMapKeyId ? (
              <NaverMap
                keyId={naverMapKeyId}
                address={clinicInfo.address}
                position={clinicInfo.mapPosition}
              />
            ) : (
              <PhotoPlaceholder
                alt="병원 위치 지도 자리"
                className="aspect-[4/3] w-full md:aspect-[16/9] lg:aspect-[4/3]"
              />
            )}
            {/* 주소와 바로 쓰는 동작(복사·전화)을 지도 바로 아래 한 묶음으로 둔다 */}
            <div className="flex flex-col gap-3">
              <address className="text-body-lg text-foreground not-italic">
                {clinicInfo.address}
              </address>
              {/* relative: 주소 복사 결과 알림이 이 줄 바로 아래에 붙는다(copy-address-button.tsx) */}
              <div className="relative flex flex-wrap gap-3">
                <CopyAddressButton address={clinicInfo.address} />
                <AnchorButton href={phoneLink.href}>
                  <Phone className="size-4" aria-hidden />
                  전화하기
                </AnchorButton>
              </div>
            </div>
          </section>

          <div className="flex flex-col gap-10">
            <section
              aria-labelledby="loc-transit"
              className="flex flex-col gap-4"
            >
              <SectionTitle id="loc-transit">오시는 법</SectionTitle>
              <ul className="flex flex-col gap-2 text-body text-foreground">
                {transit.map((line) => (
                  <li key={line}>{line}</li>
                ))}
                <li>{clinicInfo.parking}</li>
              </ul>
            </section>

            <section
              aria-labelledby="loc-hours"
              className="flex flex-col gap-4"
            >
              <SectionTitle id="loc-hours">진료시간</SectionTitle>
              <div className="side-bar-gutter-escape">
                <table className="w-full border-collapse text-body">
                  <caption className="sr-only">진료시간표</caption>
                  <tbody>
                    {hoursTable(clinicHours).map((row) => (
                      <tr key={row.label}>
                        <th
                          scope="row"
                          className="w-24 border border-border bg-secondary px-3 py-3 text-left font-medium"
                        >
                          {row.label}
                        </th>
                        <td className="border border-border bg-card px-3 py-3">
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>

        <div className="-mx-4 mt-12 md:mx-0">
          <Suspense fallback={null}>
            <ScheduleSection mode="line" />
          </Suspense>
        </div>

        <section
          aria-labelledby="loc-doctors"
          className="mt-12 flex flex-col gap-4"
        >
          <SectionTitle id="loc-doctors">원장님별 진료 요일</SectionTitle>
          <div className="side-bar-gutter-escape">
            <table className="w-full table-fixed border-collapse text-center text-body">
              <caption className="sr-only">원장님별 요일 진료</caption>
              <thead className="bg-secondary text-label md:text-body">
                <tr>
                  <th
                    scope="col"
                    className="w-24 border border-border px-2 py-3 font-medium"
                  >
                    진료실
                  </th>
                  {scheduleWeekdays.map((day) => (
                    <th
                      key={day.key}
                      scope="col"
                      className="border border-border px-1 py-3 font-medium"
                    >
                      {day.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {doctorMembers.map((doctor) => (
                  <tr key={doctor.id}>
                    <th
                      scope="row"
                      className="border border-border bg-card px-2 py-3 text-label font-medium md:text-body"
                    >
                      {doctor.roomNumber}진료실
                      <span className="block font-normal text-muted-foreground">
                        {doctor.name}
                      </span>
                    </th>
                    {scheduleWeekdays.map((day) => (
                      <WeeklyScheduleCell
                        key={day.key}
                        status={
                          doctor.weeklySchedule?.find(
                            (item) => item.day === day.key,
                          )?.status ?? "open"
                        }
                      />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </ReadyGate>
    </main>
  );
}
