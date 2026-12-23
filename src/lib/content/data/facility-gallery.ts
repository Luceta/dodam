// 내부시설 사진 코드 데이터(PRD 7-1: 사진 11장, 원문에 텍스트 없음). 기본 내용 넣기(scripts/seed-content.ts)가 Payload Global facility-gallery 로 옮긴다.
// 시설 나눔과 캡션은 사진 내용을 보고 붙인 임시값이라 병원 확인이 필요하다(확인 필요 35번).
// 시설 이름·순서는 처음 값일 뿐이고, 이후에는 관리 화면에서 추가·삭제·이름 고치기 한다(사용자 승인 2026-12-23).
import type { FacilityGallery, FacilityPhoto } from "@/lib/content/types"

const photo = (file: string, caption: string): FacilityPhoto => ({
  photo: { src: `/images/facilities/${file}`, alt: `${caption} 사진` },
  caption,
})

export const facilityGallery: FacilityGallery = {
  zones: [
    {
      name: "접수·대기실",
      photos: [
        photo("1.jpg", "병원 입구"),
        photo("2.jpg", "접수대"),
        photo("3.jpg", "대기실"),
        photo("7.jpg", "복도 거울 코너"),
        photo("11.jpg", "대기 공간 입구"),
      ],
    },
    {
      name: "진료실",
      photos: [
        photo("4.jpg", "진료실 복도"),
        photo("5.jpg", "진료실"),
        photo("6.jpg", "진료실 상담 공간"),
      ],
    },
    { name: "검사실", photos: [photo("8.jpg", "검사실 복도")] },
    { name: "치료실", photos: [photo("10.jpg", "치료실")] },
    { name: "상담실", photos: [photo("9.jpg", "상담실")] },
  ],
}
