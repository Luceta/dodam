import type { Metadata } from "next";
import Link from "next/link";
import { PageSkeleton } from "@/components/site/page-skeleton";
import { doctors } from "./_data";

export const metadata: Metadata = { title: "의료진" };

// 의료진 전체 목록. REST 관례대로 /doctors 는 목록, /doctors/[room] 은 한 명이다.
// 머리말 "의료진" 메뉴는 PRD 11-1 대로 1진료실 상세(/doctors/1)로 연결한다.
export default function Page() {
  return (
    <PageSkeleton title="의료진">
      <ul className="mt-6 grid gap-3 md:grid-cols-3">
        {doctors.map((doctor) => (
          <li key={doctor.id}>
            <Link
              href={`/doctors/${doctor.id}`}
              className="block rounded-lg border border-border p-4 text-foreground"
            >
              {doctor.label}
            </Link>
          </li>
        ))}
      </ul>
    </PageSkeleton>
  );
}
