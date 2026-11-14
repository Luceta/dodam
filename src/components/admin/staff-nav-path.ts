// 사이드바에서 "지금 보고 있는 메뉴"인지 판정한다(순수 함수).
// 초진접수는 첫 화면(/admin)과 접수 글 상세(/admin/intake/{publicId})를 함께 맡는다.
// 그 밖의 메뉴는 자기 주소와 그 아래 주소다(/admin/staff, /admin/facilities …).
// 돌려주는 값은 aria-current 에 그대로 쓴다: 그 메뉴의 화면이면 "page", 그 아래 화면(접수 글 상세 등)이면 "true".
export type NavCurrent = "page" | "true" | undefined

export function navCurrent(href: string, pathname: string): NavCurrent {
  const path = pathname.replace(/\/+$/, "") || "/"
  if (path === href) return "page"
  if (href === "/admin") {
    return path === "/admin/intake" || path.startsWith("/admin/intake/")
      ? "true"
      : undefined
  }
  return path.startsWith(`${href}/`) ? "true" : undefined
}
