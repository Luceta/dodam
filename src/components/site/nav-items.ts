import { getDoctors } from "@/lib/content/queries"

// 머리말·모바일 메뉴 공통 메뉴 6개(PRD 4장). 자주 묻는 질문은 메뉴에 넣지 않는다.
// 공지사항은 2026-11-13 메뉴·목록 페이지를 뺐다. 초진접수 공지 상세(/notices/[id])는 남는다.
// 의료진은 PRD 11-1 대로 1진료실 원장 상세로 간다. 직원 id 는 DB 가 매기므로(2차) 코드에 숫자를 두지 않고
// 의료진 데이터에서 1진료실 원장(없으면 표시 순서 첫 원장)을 찾는다. 원장이 없으면 의료진 목록으로 간다.
export async function getNavItems() {
  const doctors = await getDoctors()
  const firstDoctor =
    doctors.find((doctor) => doctor.roomNumber === 1) ?? doctors[0]
  return [
    {
      href: firstDoctor ? `/doctors/${firstDoctor.id}` : "/doctors",
      label: "의료진",
    },
    { href: "/counselors", label: "상담진" },
    { href: "/guide", label: "진료 안내" },
    { href: "/programs", label: "치료 프로그램" },
    { href: "/facilities", label: "내부시설" },
    { href: "/location", label: "오시는 길" },
  ] as const
}

export const intakeHref = "/intake"
