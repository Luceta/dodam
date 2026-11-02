import type { SVGProps } from "react"

// 브랜드 아이콘 중 react-icons 에 알맞은 모양이 없는 것(사용자 결정 2026-11-02).
// 색은 currentColor 로 받는다. 코드에 색값을 쓰지 않는다.

// 카카오톡 말풍선. 와이어프레임 HomeJFix 하단 문의 버튼의 둥근 말풍선 모양이다. 색은 currentColor.
function KakaoBubbleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 4C7.03 4 3 7.13 3 11c0 2.47 1.65 4.64 4.14 5.88l-.84 3.07c-.07.27.23.48.46.33l3.6-2.38c.53.07 1.08.1 1.64.1 4.97 0 9-3.13 9-7s-4.03-7-9-7z" />
    </svg>
  )
}

export { KakaoBubbleIcon }
