import type { Metadata } from "next";
import { MapPin, Phone } from "lucide-react";
import { Suspense } from "react";

import { getContactLinks } from "@/components/site/contact-links";
import { Breadcrumb } from "@/components/site/breadcrumb";
import { ClinicStatusNow } from "@/components/site/clinic-status";
import { AnchorButton } from "@/components/site/link-button";
import { PhotoPlaceholder } from "@/components/site/photo-placeholder";
import { ScheduleSection } from "@/components/site/schedule-section";
import {
  scheduleWeekdays,
  WeeklyScheduleCell,
} from "@/components/site/weekly-schedule-cell";
import { hoursTable } from "@/lib/content/hours";
import {
  getClinicHours,
  getClinicInfo,
  getDoctors,
} from "@/lib/content/queries";
import { CopyAddressButton } from "./_components/copy-address-button";
import { KakaoMap } from "./_components/kakao-map";

// 카카오맵 JavaScript 키. 빌드 때 값이 들어간다. 없으면 지도 자리 표시 면만 보인다
const kakaoMapAppKey = process.env.NEXT_PUBLIC_KAKAO_MAP_APP_KEY ?? "";

export const metadata: Metadata = { title: "오시는 길" };

function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="font-heading text-heading font-bold text-foreground">
      {children}
    </h2>
  );
}

// 오시는 길(F011, F002). 지도 표시 방식은 확인 필요 35번, 주소 표기는 34번, 진료 요일 값은 24번이다.
// 지도 앱 링크는 clinic-info.mapLinks 에 값이 있을 때만 버튼으로 보인다(지금은 값이 없어 숨김).
// 이번 달 진료 일정 한 줄의 "일정 보기"는 진료 일정 팝업을 연다(Task 013, 노출 중인 팝업이 있을 때만).
// 진료 상태는 진료시간 제목 옆에 요청 시점으로 계산해 보인다(Task 009, F002).
export default async function Page() {
  const [clinicInfo, clinicHours, doctorMembers] = await Promise.all([
    getClinicInfo(),
    getClinicHours(),
    getDoctors(),
  ]);
  const { phoneLink } = getContactLinks(clinicInfo);
  const transit = clinicInfo.transit.split(" / ");
  // 네이버 지도·카카오맵 순서. 데이터에 없거나 주소가 빈 항목은 버튼을 만들지 않는다
  const mapLinks = ["네이버 지도", "카카오맵"].flatMap((name) =>
    clinicInfo.mapLinks.filter((link) => link.name === name && link.url !== ""),
  );

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-6 md:py-10"
    >
      <Breadcrumb items={[{ label: "오시는 길" }]} />
      <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground">
        오시는 길
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="loc-map" className="flex flex-col gap-4">
          <h2 id="loc-map" className="sr-only">
            지도와 주소
          </h2>
          {/* 카카오맵 키가 있으면 지도를, 없으면 자리 표시 면을 그린다(지도 표시 방식: 사용자 결정, 카카오맵 API) */}
          {kakaoMapAppKey ? (
            <KakaoMap appKey={kakaoMapAppKey} address={clinicInfo.address} />
          ) : (
            <PhotoPlaceholder
              alt="병원 위치 지도 자리"
              className="aspect-[4/3] w-full"
            />
          )}
          {/* 지도 앱 링크는 값이 있는 것만 버튼으로 둔다. 하나도 없으면 줄째 숨긴다(PRD 11-1) */}
          {mapLinks.length > 0 ? (
            <div className="flex flex-wrap gap-3">
              {mapLinks.map((link) => (
                <AnchorButton
                  key={link.name}
                  variant="outline"
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MapPin className="size-4" aria-hidden />
                  {link.name}
                </AnchorButton>
              ))}
            </div>
          ) : null}
          <address className="flex flex-col gap-2 not-italic">
            <p className="text-body-lg text-foreground">{clinicInfo.address}</p>
            <p className="text-body text-foreground">
              Tel.{" "}
              <a
                href={phoneLink.href}
                className="inline-flex min-h-11 items-center underline underline-offset-4"
              >
                {clinicInfo.phone}
              </a>
            </p>
          </address>
          <div className="flex flex-wrap gap-3">
            <CopyAddressButton address={clinicInfo.address} />
            <AnchorButton href={phoneLink.href}>
              <Phone className="size-4" aria-hidden />
              전화하기
            </AnchorButton>
          </div>
        </section>

        <div className="flex flex-col gap-10">
          <section
            aria-labelledby="loc-transit"
            className="flex flex-col gap-3"
          >
            <SectionTitle id="loc-transit">오시는 법</SectionTitle>
            <ul className="flex flex-col gap-1 text-body text-foreground">
              {transit.map((line) => (
                <li key={line}>{line}</li>
              ))}
              <li>{clinicInfo.parking}</li>
            </ul>
          </section>

          <section aria-labelledby="loc-hours" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionTitle id="loc-hours">진료시간</SectionTitle>
              {/* 지금 진료 상태(F002). 요청 시점 계산이라 Suspense 로 감싸고, 기다리는 동안은 비워 둔다 */}
              <Suspense fallback={null}>
                <ClinicStatusNow />
              </Suspense>
            </div>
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
        <table className="w-full table-fixed border-collapse text-center text-body">
          <caption className="sr-only">원장님별 요일 진료</caption>
          <thead className="bg-secondary text-label">
            <tr>
              <th
                scope="col"
                className="w-24 border border-border px-1 py-3 text-left font-medium"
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
                  className="border border-border bg-card px-2 py-3 text-left text-label font-medium"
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
      </section>
    </main>
  );
}
