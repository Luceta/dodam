import Link from "next/link";

import { Photo } from "@/components/site/photo";
import { PHOTO_SIZES } from "@/lib/content/photo-sizes";
import type { StaffMember } from "@/lib/content/types";

// 원장님 카드. 카드 전체가 상세 링크다(다른 원장님 카드, 의료진 목록).
// priority: 첫 화면에 보이는 카드(의료진 목록). 사진을 글과 동시에 받는다.
export function DoctorCard({
  doctor,
  priority,
}: {
  doctor: StaffMember;
  priority?: boolean;
}) {
  return (
    <Link
      href={`/doctors/${doctor.id}`}
      className="flex h-full flex-col gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-main-hover active:border-main-hover focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Photo
        image={doctor.photo}
        position="top"
        sizes={PHOTO_SIZES.doctorCard}
        priority={priority}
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
