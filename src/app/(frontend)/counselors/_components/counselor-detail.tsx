import { KakaoBubbleIcon } from "@/components/site/brand-icons";
import Link from "next/link";

import { AnchorButton } from "@/components/site/link-button";
import { Photo } from "@/components/site/photo";
import type { StaffMember } from "@/lib/content/types";
import { getClinicInfo, getCounselors } from "@/lib/content/queries";
import { counselingMatrix, counselingWeekdays } from "./counseling-schedule";
import { cn } from "@/lib/utils";

// 상담진 2안(와이어프레임 CounselorE2*) 본문 조각. 모두 서버 컴포넌트다.
// 선생님 선택은 /counselors/[id] 경로로 나눈다(탭 = 링크, 전환 동작 없이 페이지 이동).

type Weekday = (typeof counselingWeekdays)[number];
type ScheduleRow = (typeof counselingMatrix)[number];

function scheduleOf(memberId: number): ScheduleRow | undefined {
  return counselingMatrix.find((row) => row.memberId === memberId);
}

function noteOf(row: ScheduleRow | undefined, day: Weekday) {
  return (row?.days as Partial<Record<Weekday, string>> | undefined)?.[day];
}

// 칸이 좁으면(360px, 1280px 의 옆 열 표) "검사·" / "상담" 두 줄로 나뉘게 줄바꿈 자리를 둔다(셀에 break-keep 을 함께 줘야 음절 중간에서 끊기지 않는다)
function breakable(note: string) {
  return note.replace("·", "·​");
}

export function counselorHref(member: StaffMember) {
  return `/counselors/${member.id}`;
}

function EmptyCell() {
  return (
    <>
      <span aria-hidden>–</span>
      <span className="sr-only">상담 없음</span>
    </>
  );
}

// 요일별 상담 일정 표: 상담사 × 월~토. 표 틀(머리 행 배경·칸 테두리·768px 부터 16px·가운데 정렬)은 의료진 진료 요일 표와 같게 둔다.
export async function CounselingMatrixTable() {
  const counselorMembers = await getCounselors();
  return (
    <table className="w-full table-fixed border-collapse text-center text-label md:text-body">
      <caption className="sr-only">상담사별 요일 상담 일정</caption>
      <thead className="bg-secondary">
        <tr>
          <th
            scope="col"
            className="w-[28%] border border-border px-2 py-3 font-medium"
          >
            상담사
          </th>
          {counselingWeekdays.map((day) => (
            <th
              key={day}
              scope="col"
              className="border border-border px-1 py-3 font-medium"
            >
              {day}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {counselorMembers.map((member) => {
          const row = scheduleOf(member.id);
          return (
            <tr key={member.id}>
              <th
                scope="row"
                className="border border-border bg-card px-2 py-3 font-medium"
              >
                <span className="block text-caption text-muted-foreground">
                  {member.title}
                </span>
                {member.name}
              </th>
              {counselingWeekdays.map((day) => {
                const note = noteOf(row, day);
                return note ? (
                  <td
                    key={day}
                    className="border border-border bg-secondary px-1 py-3 text-caption font-semibold text-secondary-foreground break-keep md:text-label"
                  >
                    {breakable(note)}
                  </td>
                ) : (
                  <td
                    key={day}
                    className="border border-border bg-card px-1 py-3 text-muted-foreground"
                  >
                    <EmptyCell />
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// 선생님 선택 탭. 2안 보드처럼 직함 위, 이름 아래 두 줄이고 선택된 탭은 밑줄로 표시한다.
export async function CounselorTabs({ current }: { current: StaffMember }) {
  const counselorMembers = await getCounselors();
  return (
    <nav aria-label="상담 선생님 선택" className="-mx-4 md:mx-0">
      <ul className="flex gap-1 overflow-x-auto border-b border-border px-4 md:px-0">
        {counselorMembers.map((member) => {
          const selected = member.id === current.id;
          return (
            <li key={member.id} className="shrink-0">
              <Link
                href={counselorHref(member)}
                scroll={false}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "-mb-px inline-flex min-h-13 flex-col justify-center border-b-2 px-3 text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring md:px-4.5",
                  selected ? "border-primary" : "border-transparent",
                )}
              >
                <span className="text-caption text-muted-foreground">
                  {member.title}
                </span>
                <span
                  className={cn(
                    "text-body",
                    selected ? "font-bold" : "font-normal",
                  )}
                >
                  {member.name}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// 선생님 한 분: 사진 + 직함·이름·담당·상담 요일 표·문의 버튼
export async function CounselorProfile({ member }: { member: StaffMember }) {
  const clinicInfo = await getClinicInfo();
  const labKakao = clinicInfo.kakaoChannels.find(
    (channel) => channel.name === "연구소",
  );
  const row = scheduleOf(member.id);

  return (
    <section
      id="counselor-detail"
      aria-labelledby="counselor-name"
      className="grid gap-6 md:grid-cols-[18rem_minmax(0,1fr)] md:items-center md:gap-10 lg:grid-cols-[22.5rem_minmax(0,1fr)] lg:gap-14"
    >
      <Photo
        image={member.photo}
        position="top"
        sizes="(min-width: 1024px) 360px, (min-width: 768px) 288px, 100vw"
        className="h-80 w-full md:h-96 lg:h-110"
      />
      <div className="flex min-w-0 flex-col items-start gap-3">
        <p className="rounded-sm bg-secondary px-2.5 py-0.5 text-label font-semibold text-secondary-foreground">
          {member.title}
        </p>
        <h2
          id="counselor-name"
          className="font-heading text-display-2 font-bold text-foreground"
        >
          {member.name} 선생님
        </h2>
        <p className="text-label text-muted-foreground">
          {[clinicInfo.clinicNames[1], ...(row?.services ?? [])].join(" · ")}
        </p>

        <div className="mt-1 flex w-full flex-col gap-1.5">
          <h3 className="text-label font-semibold text-brand-accent-text">
            상담 요일
          </h3>
          <table className="w-full table-fixed border-collapse text-center text-label md:text-body">
            <caption className="sr-only">
              {member.name} {member.title} 요일별 상담
            </caption>
            <thead className="bg-secondary">
              <tr>
                {counselingWeekdays.map((day) => (
                  <th
                    key={day}
                    scope="col"
                    className="border border-border px-1 py-3 font-medium"
                  >
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {counselingWeekdays.map((day) => {
                  const note = noteOf(row, day);
                  return note ? (
                    <td
                      key={day}
                      className="border border-border bg-card px-1 py-3 text-caption font-semibold text-foreground break-keep md:text-body"
                    >
                      <span
                        aria-hidden
                        className="mx-auto mb-1 block size-2.5 rounded-full bg-primary"
                      />
                      {breakable(note)}
                    </td>
                  ) : (
                    <td
                      key={day}
                      className="border border-border bg-card px-1 py-3 text-muted-foreground"
                    >
                      <EmptyCell />
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>

        {labKakao ? (
          <AnchorButton
            href={labKakao.url}
            target="_blank"
            rel="noopener noreferrer"
            variant="kakao"
            className="mt-1"
          >
            <KakaoBubbleIcon className="size-4" aria-hidden />
            연구소 카카오톡 문의
          </AnchorButton>
        ) : null}
      </div>
    </section>
  );
}

// 약력: 자격(affiliation) / 경력(career) 두 묶음. 원문(PRD 7-3) 문장 그대로다.
const careerGroups = [
  { category: "affiliation", label: "자격" },
  { category: "career", label: "경력" },
] as const;

export function CounselorCareers({ member }: { member: StaffMember }) {
  const groups = careerGroups
    .map((group) => ({
      ...group,
      items: member.careers.filter(
        (career) => career.category === group.category,
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <section
      aria-labelledby="counselor-careers"
      className="flex flex-col gap-3"
    >
      <h2
        id="counselor-careers"
        className="font-heading text-heading font-bold text-foreground"
      >
        약력
      </h2>
      <div className="grid gap-5 md:grid-cols-2 md:gap-x-10">
        {groups.map((group) => (
          <div
            key={group.category}
            className="flex flex-col gap-2 border-t border-input pt-3.5"
          >
            <h3 className="text-body font-bold text-foreground">
              {group.label}
            </h3>
            <ul className="list-disc pl-[18px] text-body text-foreground">
              {group.items.map((item) => (
                <li key={item.content}>{item.content}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

// 다른 상담 선생님 카드. 누르면 해당 선생님 상세(위쪽 사진·요일 영역)로 이동한다.
export async function OtherCounselors({ current }: { current: StaffMember }) {
  const others = (await getCounselors()).filter(
    (member) => member.id !== current.id,
  );

  return (
    <section aria-labelledby="counselor-others" className="flex flex-col gap-3">
      <h2
        id="counselor-others"
        className="font-heading text-heading font-bold text-foreground"
      >
        다른 상담 선생님
      </h2>
      <ul className="grid gap-3 md:grid-cols-2">
        {others.map((member) => {
          const row = scheduleOf(member.id);
          return (
            <li key={member.id}>
              <Link
                href={`${counselorHref(member)}#counselor-detail`}
                className="flex items-center gap-3.5 rounded-lg border border-border bg-card p-3.5 text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Photo
                  image={{ src: member.photo.src, alt: "" }}
                  position="top"
                  sizes="56px"
                  className="size-14 shrink-0"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="text-caption text-muted-foreground">
                    {member.title}
                  </span>
                  <span className="text-body font-bold">
                    {member.name} 선생님
                  </span>
                  {row ? (
                    <span className="text-label text-muted-foreground">
                      {row.dayLabel} · {row.services.join("·")}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
