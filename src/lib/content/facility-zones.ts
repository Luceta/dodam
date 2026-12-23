import type { FacilityZone } from "@/lib/content/types"

// 내부시설 시설(탭) 목록 도우미. 시설 이름과 순서는 관리자가 정한다(facility-gallery Global, 사용자 승인 2026-12-23)

/** 사진이 한 장이라도 있는 시설. 0장인 시설은 탭째 숨긴다(PRD F010). 순서는 관리자가 정한 순서 그대로 */
export function visibleFacilityZones(zones: readonly FacilityZone[]) {
  return zones.filter((zone) => zone.photos.length > 0)
}

/** 내부시설에 들어가면 처음 보이는 큰 사진(첫 시설의 첫 사진). 사진이 없으면 undefined */
export function firstFacilityPhoto(zones: readonly FacilityZone[]) {
  return visibleFacilityZones(zones)[0]?.photos[0]?.photo
}

// 캡션은 비워도 된다(사용자 승인 2026-12-23). 캡션이 빈 사진은 캡션 줄을 그리지 않고,
// 크게 보기·화면 낭독기 문구에서도 캡션 부분을 빼 빈 칸이나 구분점(·, :)이 남지 않게 한다

/** 보여 줄 캡션. 비었거나 공백뿐이면 undefined(캡션 줄을 그리지 않는다) */
export function facilityCaption(caption: string): string | undefined {
  return caption.trim() || undefined
}

/** 크게 보기 아래 줄. "캡션 · 2 / 5", 캡션이 없으면 "2 / 5" */
export function facilityViewerLine(
  caption: string,
  index: number,
  total: number,
): string {
  const count = `${index + 1} / ${total}`
  const shown = facilityCaption(caption)
  return shown ? `${shown} · ${count}` : count
}

/** 크게 보기 창 제목(화면 낭독기). "진료실 사진 크게 보기: 캡션", 캡션이 없으면 "진료실 사진 크게 보기" */
export function facilityViewerTitle(zoneName: string, caption: string): string {
  const shown = facilityCaption(caption)
  return shown
    ? `${zoneName} 사진 크게 보기: ${shown}`
    : `${zoneName} 사진 크게 보기`
}

/** 썸네일 버튼 이름. "사진 2: 캡션", 캡션이 없으면 시설 이름으로 대신한다("사진 2: 진료실") */
export function facilityThumbnailLabel(
  zoneName: string,
  caption: string,
  index: number,
): string {
  return `사진 ${index + 1}: ${facilityCaption(caption) ?? zoneName}`
}
