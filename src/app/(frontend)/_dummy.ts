// Phase 2 더미: 홈 화면용 값. Task 009·010·011 에서 콘텐츠 조회 함수로 바뀐다.
// 문구는 PRD 7장 원문을 옮겼고, 원문에 없는 것은 [대괄호] 자리 표시로 둔다.
import type { Banner, IntakeCopy } from "@/lib/content/types";
import { doctorMembers } from "@/lib/dummy/staff";
import { isoDateTime } from "@/lib/kst";

export { programs } from "@/lib/dummy/programs";
export { closures } from "@/lib/dummy/closures";

export const intakeCopy: Pick<IntakeCopy, "nextOpenAt"> = {
  nextOpenAt: isoDateTime("2026-11-02T01:00:00.000Z"),
};

// 홈 사진 4장. 내부시설 사진 중에서 고른 더미이고 위치 이름은 사진 내용을 보고 붙였다(확인 필요 27번).
export const banners: readonly Banner[] = [
  { file: "1.jpg", label: "병원 입구" },
  { file: "2.jpg", label: "접수대" },
  { file: "3.jpg", label: "대기실" },
  { file: "5.jpg", label: "진료실" },
].map(({ file, label }, index) => ({
  id: index + 1,
  image: { src: `/images/facilities/${file}`, alt: `${label} 사진` },
  locationLabel: label,
  order: index + 1,
  isVisible: true,
}));

// 홈 카드는 의료진 더미에서 의사만 읽는다(PRD 7-2).
export const homeDoctors = doctorMembers;

// 도담 소식 3개(F016). 공지 + 블로그 새 글 최신순. 제목은 자리 표시이고 실제 값은 Task 011.
export const newsItems = [
  {
    kind: "공지",
    title: "10월 진료 안내",
    href: "/notices/1",
    publishedAt: isoDateTime("2026-09-29T15:00:00.000Z"),
    external: false,
  },
  {
    kind: "블로그",
    title: "블로그 새 글",
    href: "https://blog.naver.com/jj_dodam",
    publishedAt: isoDateTime("2026-09-24T15:00:00.000Z"),
    external: true,
  },
  {
    kind: "공지",
    title: "11월 진료 안내",
    href: "/notices/2",
    publishedAt: isoDateTime("2026-09-16T15:00:00.000Z"),
    external: false,
  },
] as const;
