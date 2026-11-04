// 홈 사진 코드 데이터. 현재 사이트 슬라이드 이미지는 수집본에 없어(PRD 7-1) 내부시설 사진 4장을 쓴다.
// 사진 선택과 위치 이름은 사진 내용을 보고 붙인 값이라 병원 확인이 필요하다(확인 필요 27번).
import type { Banner } from "@/lib/content/types"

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
}))
