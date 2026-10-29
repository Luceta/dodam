// 머리말·모바일 메뉴 공통 메뉴 7개(PRD 4장). 자주 묻는 질문은 메뉴에 넣지 않는다.
export const navItems = [
  { href: "/doctors/1", label: "의료진" },
  { href: "/counselors", label: "상담진" },
  { href: "/guide", label: "진료 안내" },
  { href: "/programs", label: "치료 프로그램" },
  { href: "/facilities", label: "내부시설" },
  { href: "/location", label: "오시는 길" },
  { href: "/notices", label: "공지사항" },
] as const

export const intakeHref = "/intake"
