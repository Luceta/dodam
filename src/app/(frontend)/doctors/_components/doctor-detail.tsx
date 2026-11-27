import { AnchorButton } from "@/components/site/link-button";
import { PhotoPlaceholder } from "@/components/site/photo-placeholder";
import { Photo } from "@/components/site/photo";
import { PHOTO_SIZES } from "@/lib/content/photo-sizes";
import {
  scheduleWeekdays,
  WeeklyScheduleCell,
} from "@/components/site/weekly-schedule-cell";
import type { CareerCategory, StaffMember } from "@/lib/content/types";
import { hoursSummaryLine } from "@/lib/content/hours";
import { getBooks, getClinicHours, getDoctors } from "@/lib/content/queries";
import { DoctorCard } from "./doctor-card";

// 의료진 상세(F005, F006). 탭은 페이지가 그리고 여기서는 본문만 그린다.

const careerLabels: Record<CareerCategory, string> = {
  education: "학력·수련",
  career: "경력",
  affiliation: "학회·자격·연수",
  award: "수상·논문",
};

function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="font-heading text-heading font-bold text-foreground">
      {children}
    </h2>
  );
}

export async function DoctorDetail({ doctor }: { doctor: StaffMember }) {
  const [books, doctors, clinicHours] = await Promise.all([
    getBooks(),
    getDoctors(),
    getClinicHours(),
  ]);
  const doctorBooks = books.filter((book) =>
    book.translators.includes(doctor.id),
  );
  const others = doctors.filter((member) => member.id !== doctor.id);
  const careerGroups = (Object.keys(careerLabels) as CareerCategory[])
    .map((category) => ({
      category,
      items: doctor.careers.filter((career) => career.category === category),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="mt-8 flex flex-col gap-14">
      {/* 사진 + 소개 */}
      <section
        aria-labelledby="doctor-name"
        className="grid gap-8 md:grid-cols-[18rem_1fr]"
      >
        <Photo
          image={doctor.photo}
          position="top"
          sizes={PHOTO_SIZES.doctorDetail}
          priority
          className="aspect-[4/5] w-full max-w-72"
        />
        <div className="flex flex-col items-start gap-4">
          <p className="text-label font-medium text-brand-accent-text">
            {doctor.roomNumber}진료실
          </p>
          <h1
            id="doctor-name"
            className="font-heading text-display-2 font-bold text-foreground"
          >
            {doctor.name} {doctor.title}
          </h1>
          <p className="text-body-lg text-foreground">{doctor.summary}</p>
        </div>
      </section>

      {/* 진료 요일 표: 값은 확인 필요 24번이라 자리 표시 */}
      <section
        aria-labelledby="doctor-schedule"
        className="flex flex-col gap-4"
      >
        <SectionTitle id="doctor-schedule">진료 요일</SectionTitle>
        <table className="w-full table-fixed border-collapse text-center text-body">
          <caption className="sr-only">{doctor.name} 원장 요일별 진료</caption>
          <thead className="bg-secondary text-label md:text-body">
            <tr>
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
            <tr>
              {scheduleWeekdays.map((day) => (
                <WeeklyScheduleCell
                  key={day.key}
                  status={
                    doctor.weeklySchedule?.find((item) => item.day === day.key)
                      ?.status ?? "open"
                  }
                />
              ))}
            </tr>
          </tbody>
        </table>
        <p className="text-label text-muted-foreground">
          {hoursSummaryLine(clinicHours)}. 임시 휴진은 진료 일정 안내에서 확인해
          주세요.
        </p>
      </section>

      {/* 역서(F006). 표지가 없는 출간 예정 책은 표지 자리만 둔다 */}
      {doctorBooks.length > 0 ? (
        <section aria-labelledby="doctor-books" className="flex flex-col gap-4">
          <SectionTitle id="doctor-books">역서</SectionTitle>
          <p className="text-label text-muted-foreground">
            원장 번역서 원내 비치 및 판매 중
          </p>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {doctorBooks.map((book) => (
              <li key={book.id} className="flex flex-col gap-2">
                {book.cover ? (
                  <Photo
                    image={book.cover}
                    sizes="(min-width: 768px) 25vw, 50vw"
                    className="aspect-[3/4] w-full"
                  />
                ) : (
                  <PhotoPlaceholder
                    alt={`${book.title} 표지`}
                    className="aspect-[3/4] w-full"
                  />
                )}
                <p className="text-label font-medium text-foreground">
                  {book.title}
                </p>
                {book.status === "upcoming" ? (
                  <p className="text-caption text-brand-accent-text">
                    출간 예정
                  </p>
                ) : null}
                {/* 판매처 링크가 있을 때만 외부 서점으로 보낸다(PRD F006). 버튼 문구는 원문이 없다(확인 필요 35번) */}
                {book.purchaseUrl ? (
                  <AnchorButton
                    href={book.purchaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outline"
                    className="self-start"
                  >
                    [판매처 보기 — 확인 필요 35번]
                  </AnchorButton>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* 약력 블록: PRD 7-2 원문 그대로 */}
      <section aria-labelledby="doctor-careers" className="flex flex-col gap-4">
        <SectionTitle id="doctor-careers">약력</SectionTitle>
        <div className="flex flex-col gap-4">
          {careerGroups.map((group) => (
            <div
              key={group.category}
              className="rounded-lg border border-border bg-card p-5"
            >
              <h3 className="text-body font-semibold text-brand-accent-text">
                {careerLabels[group.category]}
              </h3>
              <ul className="mt-2 flex flex-col gap-1 text-body text-foreground">
                {group.items.map((item) => (
                  <li key={item.content}>{item.content}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 다른 원장님 카드 2장 */}
      <section aria-labelledby="doctor-others" className="flex flex-col gap-4">
        <SectionTitle id="doctor-others">다른 원장님</SectionTitle>
        <ul className="grid gap-4 sm:grid-cols-2">
          {others.map((member) => (
            <li key={member.id}>
              <DoctorCard doctor={member} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
