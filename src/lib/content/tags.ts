// 콘텐츠 조회 함수의 cacheTag 이름. PRD 12-2 데이터 이름과 같다.
// 2차에 Payload 저장 훅이 같은 태그를 만료시켜 화면 코드를 고치지 않고 갱신한다(PRD 13-5, F028).

export const contentTags = {
  staffMembers: "content:staff-members",
  books: "content:books",
  notices: "content:notices",
  banners: "content:banners",
  popups: "content:popups",
  closures: "content:closures",
  clinicHours: "content:clinic-hours",
  clinicInfo: "content:clinic-info",
  facilityGallery: "content:facility-gallery",
  treatmentPrograms: "content:treatment-programs",
  homeHero: "content:home-hero",
  intakeCopy: "content:intake-copy",
  faqs: "content:faqs",
} as const

export type ContentTag = (typeof contentTags)[keyof typeof contentTags]

// 네이버 블로그 RSS(외부 데이터). 코드 데이터가 아니라 contentTags 와 따로 둔다
export const blogRssTag = "content:blog-rss"
