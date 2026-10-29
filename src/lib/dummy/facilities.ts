// Phase 2 더미: 내부시설 갤러리(PRD 7-1: 사진 11장, 원문에 텍스트 없음). 구역 배정과 캡션은 사진 내용을 보고
// 붙인 임시값이라 병원 확인이 필요하다. 구역 설명·장비 목록은 확인 필요 35번이다.
import type { FacilityGalleryItem, FacilityZone } from "@/lib/content/types"

export const facilityZones: readonly { zone: FacilityZone; label: string }[] = [
  { zone: "reception", label: "접수·대기실" },
  { zone: "clinicRoom", label: "진료실" },
  { zone: "testingRoom", label: "검사실" },
  { zone: "therapyRoom", label: "치료실" },
  { zone: "counselingRoom", label: "상담실" },
]

const item = (
  zone: FacilityZone,
  file: string,
  caption: string,
): FacilityGalleryItem => ({
  zone,
  photo: { src: `/images/facilities/${file}`, alt: `${caption} 사진` },
  caption,
})

export const facilityItems: readonly FacilityGalleryItem[] = [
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
]

// 검사·치료 장비 카드(와이어프레임). HRV 는 원문 근거가 없다(확인 필요 35번).
export const equipment = [
  {
    name: "QEEG",
    description: "정량화 뇌파 검사 · 브레인맵 기반 평가",
    unverified: false,
  },
  { name: "HRV", description: "심박변이도 검사", unverified: true },
  { name: "rTMS", description: "경두개자기자극술", unverified: false },
  { name: "tDCS", description: "경두개직류자극술", unverified: false },
] as const
