import type { Metadata } from "next";
import { Copy, MapPin, Phone } from "lucide-react";

import { phoneLink } from "@/components/site/contact-links";
import { Breadcrumb } from "@/components/site/breadcrumb";
import { Button } from "@/components/site/button";
import { AnchorButton } from "@/components/site/link-button";
import { PhotoPlaceholder } from "@/components/site/photo-placeholder";
import { ScheduleLine } from "@/components/site/schedule-line";
import {
  scheduleWeekdays,
  WeeklyScheduleCell,
} from "@/components/site/weekly-schedule-cell";
import { clinicInfo, hoursTable } from "@/lib/dummy/clinic-info";
import { doctorMembers } from "@/lib/dummy/staff";

export const metadata: Metadata = { title: "오시는 길" };

function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="font-heading text-heading font-bold text-foreground">
      {children}
    </h2>
  );
}

// 오시는 길(F011, F002). 지도 표시 방식은 확인 필요 35번, 주소 표기는 34번, 진료 요일 값은 24번이다.
// 지도 앱 링크 값이 아직 없어(clinic-info.mapLinks 비어 있음) 두 버튼은 링크 없이 모양만 그린다.
// 링크가 비면 버튼을 숨기는 일, 주소 복사, 진료 상태 계산, 일정 보기(팝업 열기)는 동작이라 Task 010·013 에서 한다.
export default function Page() {
  const transit = clinicInfo.transit.split(" / ");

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
          <PhotoPlaceholder
            alt="병원 위치 지도 자리"
            className="aspect-[4/3] w-full"
          />
          <div className="flex flex-wrap gap-3">
            <AnchorButton variant="outline" aria-disabled="true">
              <MapPin className="size-4" aria-hidden />
              네이버 지도
            </AnchorButton>
            <AnchorButton variant="outline" aria-disabled="true">
              <MapPin className="size-4" aria-hidden />
              카카오맵
            </AnchorButton>
          </div>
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
            <Button type="button" variant="outline">
              <Copy className="size-4" aria-hidden />
              주소 복사
            </Button>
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
            <SectionTitle id="loc-hours">진료시간</SectionTitle>
            <table className="w-full border-collapse text-body">
              <caption className="sr-only">진료시간표</caption>
              <tbody>
                {hoursTable.map((row) => (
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
        <ScheduleLine actionLabel="일정 보기" />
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
