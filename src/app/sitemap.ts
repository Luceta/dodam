import type { MetadataRoute } from "next";

import { isNoticeVisible } from "@/lib/content/notices";
import { getCounselors, getDoctors, getNotices } from "@/lib/content/queries";
import { getSiteUrl } from "@/lib/site";

// sitemap.xml(PRD F015). 검색 결과에 올릴 공개 주소만 담는다.
// 빼는 것: /counselors(canonical 이 /counselors/{첫 id}), 초진 접수 글쓰기·글 보기·수정(noindex),
// /dev·/theme-preview(개발용), /admin·/api.
// 요청 Host 로 주소를 만들어(headers()) 요청마다 만든다. 조회 함수는 캐시돼 있어 요청마다 드는 비용은 작다.
// 공지는 게시일이 지난 것만 넣는다(게시 전 공지 주소는 404). 요청 시점이라 현재 시각으로 비교한다.
// 고정 페이지의 lastModified 는 근거 있는 날짜가 없어 두지 않는다. 공지만 게시일을 넣는다.
const staticPaths = [
  "/",
  "/doctors",
  "/guide",
  "/programs",
  "/facilities",
  "/location",
  "/notices",
  "/faq",
  "/intake",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [siteUrl, doctors, counselors, notices] = await Promise.all([
    getSiteUrl(),
    getDoctors(),
    getCounselors(),
    getNotices(),
  ]);
  const now = new Date();
  const absoluteUrl = (path: string) =>
    path === "/" ? siteUrl : `${siteUrl}${path}`;
  return [
    ...staticPaths.map((path) => ({ url: absoluteUrl(path) })),
    ...doctors.map((doctor) => ({ url: absoluteUrl(`/doctors/${doctor.id}`) })),
    ...counselors.map((counselor) => ({
      url: absoluteUrl(`/counselors/${counselor.id}`),
    })),
    ...notices
      .filter((notice) => isNoticeVisible(notice, now))
      .map((notice) => ({
        url: absoluteUrl(`/notices/${notice.id}`),
        lastModified: notice.publishedAt,
      })),
  ];
}
