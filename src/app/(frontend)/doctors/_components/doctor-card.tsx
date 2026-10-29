import Link from "next/link";

import { Photo } from "@/components/site/photo";
import type { StaffMember } from "@/lib/content/types";

// 원장님 카드. 카드 전체가 상세 링크다(다른 원장님 카드, 의료진 목록).
export function DoctorCard({ doctor }: { doctor: StaffMember }) {
  return (
    <Link
      href={`/doctors/${doctor.roomNumber}`}
      className="flex h-full flex-col gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-main-hover active:border-main-hover focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Photo
        image={doctor.photo}
        position="top"
        sizes="(min-width: 768px) 320px, 100vw"
        className="aspect-[4/3] w-full sm:aspect-[4/5]"
      />
      <p className="text-label text-brand-accent-text">
        {doctor.roomNumber}진료실
      </p>
      <h3 className="text-body-lg font-bold text-foreground">
        {doctor.name} {doctor.title}
      </h3>
      <p className="text-label text-muted-foreground">{doctor.summary}</p>
    </Link>
  );
}
