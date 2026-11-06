// 홈 사진 코드 데이터. 현재 홈페이지(dodam-mind.com) 첫 화면 캐러셀의 사진 4장을 같은 순서로 쓴다
// (public/images/home, 2026-11-05 사용자 요청으로 옮김). 위치 이름은 사진 내용을 보고 붙인 값이다(확인 필요 27번).
import type { Banner } from "@/lib/content/types"

export const banners: readonly Banner[] = [
  { file: "1.jpg", label: "접수대" },
  { file: "2.jpg", label: "대기실" },
  { file: "3.jpg", label: "진료실 복도" },
  { file: "4.jpg", label: "원장님 세 분" },
].map(({ file, label }, index) => ({
  id: index + 1,
  image: { src: `/images/home/${file}`, alt: `${label} 사진` },
  locationLabel: label,
  order: index + 1,
  isVisible: true,
}))
