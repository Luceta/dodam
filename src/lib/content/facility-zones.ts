import type { FacilityGalleryItem, FacilityZone } from "@/lib/content/types"

// 내부시설 구역 탭 이름과 순서. 구역 설명은 확인 필요 35번이다
export const facilityZones: readonly { zone: FacilityZone; label: string }[] = [
  { zone: "reception", label: "접수·대기실" },
  { zone: "clinicRoom", label: "진료실" },
  { zone: "testingRoom", label: "검사실" },
  { zone: "therapyRoom", label: "치료실" },
  { zone: "counselingRoom", label: "상담실" },
]

/** 사진이 한 장이라도 있는 구역. 0장인 구역은 탭째 숨긴다(PRD F010) */
export function visibleFacilityZones(items: readonly FacilityGalleryItem[]) {
  return facilityZones.filter(({ zone }) =>
    items.some((item) => item.zone === zone),
  )
}

/** 내부시설에 들어가면 처음 보이는 큰 사진(첫 구역의 첫 사진). 사진이 없으면 undefined */
export function firstFacilityPhoto(items: readonly FacilityGalleryItem[]) {
  const [first] = visibleFacilityZones(items)
  return first
    ? items.find((item) => item.zone === first.zone)?.photo
    : undefined
}
