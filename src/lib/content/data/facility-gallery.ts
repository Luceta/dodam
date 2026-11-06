// 내부시설 사진 코드 데이터(PRD 7-1: 사진 11장, 원문에 텍스트 없음). 2차에 Payload Global facility-gallery 로 옮긴다.
// 구역 배정과 캡션은 사진 내용을 보고 붙인 임시값이라 병원 확인이 필요하다(확인 필요 35번).
import type {
  FacilityGallery,
  FacilityGalleryItem,
  FacilityZone,
} from "@/lib/content/types"

const item = (
  zone: FacilityZone,
  file: string,
  caption: string,
): FacilityGalleryItem => ({
  zone,
  photo: { src: `/images/facilities/${file}`, alt: `${caption} 사진` },
  caption,
})

export const facilityGallery: FacilityGallery = {
  items: [
    item("reception", "1.jpg", "병원 입구"),
    item("reception", "2.jpg", "접수대"),
    item("reception", "3.jpg", "대기실"),
    item("reception", "7.jpg", "복도 거울 코너"),
    item("reception", "11.jpg", "대기 공간 입구"),
    item("clinicRoom", "4.jpg", "진료실 복도"),
    item("clinicRoom", "5.jpg", "진료실"),
    item("clinicRoom", "6.jpg", "진료실 상담 공간"),
    item("testingRoom", "8.jpg", "검사실 복도"),
    item("therapyRoom", "10.jpg", "치료실"),
    item("counselingRoom", "9.jpg", "상담실"),
  ],
}
