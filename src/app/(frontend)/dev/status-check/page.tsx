import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ClinicStatusLabel } from "@/components/site/clinic-status";
import { getClinicStatus } from "@/lib/clinic-status";
import { clinicHours } from "@/lib/content/data/clinic-hours";
import type { Closure } from "@/lib/content/types";
import { isoDateTime } from "@/lib/kst";

// 진료 상태 경계 시각 검토 화면(개발 서버 전용, production 은 404). /dev/screen-states 와 같은 방식이다.
// 실제 화면(오시는 길)은 접속 시각 하나만 보이므로, 경계 시각마다 같은 표시 컴포넌트로 그려 Playwright 로 글자를 확인한다.
// 시각은 한국 시각이고 진료시간은 실제 코드 데이터, 휴진은 검토용 가짜 값이다.
const isProduction = process.env.NODE_ENV === "production";

export const metadata: Metadata = isProduction
  ? {}
  : { title: "진료 상태 경계 시각", robots: { index: false } };

// 11-03(화) ~ 11-04(수) 전체 휴진(검토용)
const sampleClosure: Closure = {
  id: 1,
  startDate: isoDateTime("2026-11-02T15:00:00.000Z"),
  endDate: isoDateTime("2026-11-03T15:00:00.000Z"),
  kind: "full",
  homeLabel: "검토용 휴진",
  showBanner: false,
  includeInSchedule: false,
};

const cases: readonly { at: string; note: string; withClosure?: boolean }[] = [
  { at: "2026-11-02 09:59", note: "월 진료 시작 전" },
  { at: "2026-11-02 10:00", note: "월 진료 시작" },
  { at: "2026-11-02 13:00", note: "월 점심 시작" },
  { at: "2026-11-02 14:29", note: "월 점심 끝나기 전" },
  { at: "2026-11-02 14:30", note: "월 점심 종료" },
  { at: "2026-11-02 18:59", note: "월 진료 종료 전" },
  { at: "2026-11-02 19:00", note: "월 진료 종료" },
  { at: "2026-11-07 12:30", note: "토 (점심 없음)" },
  { at: "2026-11-07 13:00", note: "토 진료 종료" },
  { at: "2026-11-08 11:00", note: "일" },
  { at: "2026-11-02 23:59", note: "휴진 시작 전날", withClosure: true },
  { at: "2026-11-03 00:30", note: "휴진 시작일 00:30", withClosure: true },
  { at: "2026-11-04 11:00", note: "휴진 종료일", withClosure: true },
  { at: "2026-11-05 11:00", note: "휴진 다음 날", withClosure: true },
];

export default function Page() {
  if (isProduction) notFound();

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 md:px-6 md:py-10"
    >
      <h1 className="font-heading text-display-2 text-foreground">
        진료 상태 경계 시각
      </h1>
      <p className="mt-3 text-muted-foreground">
        개발용 페이지입니다. 휴진 줄은 11월 3~4일 검토용 휴진을 넣어 계산합니다.
      </p>
      <table className="mt-6 w-full border-collapse text-body">
        <caption className="sr-only">경계 시각별 진료 상태</caption>
        <thead>
          <tr>
            <th
              scope="col"
              className="border border-border px-3 py-2 text-left"
            >
              한국 시각
            </th>
            <th
              scope="col"
              className="border border-border px-3 py-2 text-left"
            >
              경우
            </th>
            <th
              scope="col"
              className="border border-border px-3 py-2 text-left"
            >
              표시
            </th>
          </tr>
        </thead>
        <tbody>
          {cases.map(({ at, note, withClosure }) => {
            const now = new Date(`${at.replace(" ", "T")}:00+09:00`);
            const status = getClinicStatus(
              now,
              clinicHours,
              withClosure ? [sampleClosure] : [],
            );
            return (
              <tr key={at + note} data-at={at}>
                <td className="border border-border px-3 py-2">{at}</td>
                <td className="border border-border px-3 py-2">{note}</td>
                <td className="border border-border px-3 py-2">
                  <ClinicStatusLabel status={status} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </main>
  );
}
