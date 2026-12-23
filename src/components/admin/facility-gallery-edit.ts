import { checkFacilityZoneNames, type FacilityZoneInput } from "./content-input"
import type { AdminFacilityPhoto, AdminFacilityZone } from "./content-types"

// 내부시설 화면(content-facilities.tsx)의 목록 편집 순수 함수(Task 024-2). 화면 상태를 바꾸지 않고 새 배열을 돌려준다.
// 시설 추가·삭제·이름 고치기(사용자 승인 2026-12-23). 순서 바꾸기는 두지 않는다(새 시설은 맨 뒤).

/** 목록 맨 뒤에 이름이 빈 새 시설을 붙인다 */
export function addFacilityZone(
  zones: readonly AdminFacilityZone[],
  id: string,
): AdminFacilityZone[] {
  return [...zones, { id, name: "", isNew: true, photos: [] }]
}

/** 시설을 목록에서 뺀다. 그 시설의 사진 줄도 함께 빠진다(media 문서는 지우지 않는다) */
export function removeFacilityZone(
  zones: readonly AdminFacilityZone[],
  id: string,
): AdminFacilityZone[] {
  return zones.filter((zone) => zone.id !== id)
}

/** 시설 이름을 입력한 값 그대로 바꾼다(다듬기는 저장할 때) */
export function renameFacilityZone(
  zones: readonly AdminFacilityZone[],
  id: string,
  name: string,
): AdminFacilityZone[] {
  return zones.map((zone) => (zone.id === id ? { ...zone, name } : zone))
}

/**
 * 시설을 뺀 뒤 포커스를 둘 곳. × 버튼이 사라져 포커스가 흩어지지 않게 한다.
 * 다음 시설의 × → 앞 시설의 × → 위쪽 "+ 시설 추가" 순서
 */
export function focusAfterZoneRemove(
  zones: readonly AdminFacilityZone[],
  id: string,
): { kind: "zone"; id: string } | { kind: "addZone" } {
  const index = zones.findIndex((zone) => zone.id === id)
  const next = index === -1 ? undefined : (zones[index + 1] ?? zones[index - 1])
  return next ? { kind: "zone", id: next.id } : { kind: "addZone" }
}

/** 저장 전에 칸 아래에 보일 시설 이름 오류(시설 id → 문구). 규칙은 저장 검증과 같다(content-input.ts) */
export function checkFacilityZones(
  zones: readonly AdminFacilityZone[],
): Map<string, string> {
  const problems = checkFacilityZoneNames(zones.map(({ name }) => name))
  const errors = new Map<string, string>()
  zones.forEach(({ id }, index) => {
    const problem = problems[index]
    if (problem) errors.set(id, problem)
  })
  return errors
}

/** 저장에 성공한 뒤의 목록: 이름·캡션을 저장된 값(다듬은 값)으로 맞추고, 새 시설도 이제 저장된 시설로 본다 */
export function markFacilityZonesSaved(
  zones: readonly AdminFacilityZone[],
): AdminFacilityZone[] {
  return zones.map((zone) => ({
    ...zone,
    name: zone.name.trim(),
    isNew: false,
    photos: zone.photos.map((photo) => ({
      ...photo,
      caption: photo.caption.trim(),
    })),
  }))
}

/** 시설 사진 목록 끝에 사진을 붙인다 */
export function appendFacilityPhoto(
  zones: readonly AdminFacilityZone[],
  zoneId: string,
  photo: AdminFacilityPhoto,
): AdminFacilityZone[] {
  return zones.map((entry) =>
    entry.id === zoneId
      ? { ...entry, photos: [...entry.photos, photo] }
      : entry,
  )
}

/** 사진 캡션을 입력한 값 그대로 바꾼다(비워도 된다. 다듬기는 저장할 때 서버가 한다) */
export function setFacilityPhotoCaption(
  zones: readonly AdminFacilityZone[],
  id: string,
  caption: string,
): AdminFacilityZone[] {
  return zones.map((entry) =>
    entry.photos.some((photo) => photo.id === id)
      ? {
          ...entry,
          photos: entry.photos.map((photo) =>
            photo.id === id ? { ...photo, caption } : photo,
          ),
        }
      : entry,
  )
}

/**
 * "+ 추가"로 올리는 사진의 설명 글(alt). media 업로드는 alt 가 필수인데(media-upload.ts checkMediaAlt)
 * 사진을 먼저 고르므로 시설 이름으로 채운다(사용자 승인 2026-12-23). 이름이 비었으면 "내부시설 사진"
 */
export function facilityPhotoAlt(zoneName: string): string {
  const name = zoneName.trim()
  return name ? `${name} 사진` : "내부시설 사진"
}

/** 사진을 목록에서 뺀다(media 문서는 지우지 않는다) */
export function removeFacilityPhoto(
  zones: readonly AdminFacilityZone[],
  id: string,
): AdminFacilityZone[] {
  return zones.map((entry) =>
    entry.photos.some((photo) => photo.id === id)
      ? { ...entry, photos: entry.photos.filter((photo) => photo.id !== id) }
      : entry,
  )
}

/**
 * 사진을 뺀 뒤 포커스를 둘 곳. 삭제 버튼이 사라져 포커스가 흩어지지 않게 한다.
 * 같은 시설의 다음 사진 → 앞 사진 → 그 시설의 "+ 추가" 순서
 */
export function focusAfterRemove(
  zones: readonly AdminFacilityZone[],
  id: string,
): { kind: "photo"; id: string } | { kind: "add"; zoneId: string } | null {
  for (const { id: zoneId, photos } of zones) {
    const index = photos.findIndex((photo) => photo.id === id)
    if (index === -1) continue
    const next = photos[index + 1] ?? photos[index - 1]
    return next ? { kind: "photo", id: next.id } : { kind: "add", zoneId }
  }
  return null
}

/**
 * 저장할 시설 목록(saveFacilityGallery 입력). 시설 순서·사진 순서를 그대로 둔다. 줄 id 는 보내지 않는다(통째로 바꾼다).
 * media 관계가 빈 사진(사진 문서가 지워진 경우)은 저장할 수 없어 뺀다. 이름 다듬기는 서버가 한다
 */
export function toFacilityGalleryZones(
  zones: readonly AdminFacilityZone[],
): FacilityZoneInput[] {
  return zones.map(({ name, photos }) => ({
    name,
    photos: photos.flatMap(({ mediaId, caption }) =>
      mediaId == null ? [] : [{ mediaId, caption }],
    ),
  }))
}

export type BelowPlacement = { left: number; width: number }

/**
 * 오른쪽 위 × 같은 작은 버튼 바로 아래에 둘 확인 창의 가로 자리(의료진 역서 ×).
 * - 창 오른쪽 끝을 버튼 오른쪽 끝에 맞추고, 구역 왼쪽 끝을 넘으면 넘는 만큼만 오른쪽으로 민다.
 * - 구역이 창보다 좁으면(좁은 화면) 구역 폭 전체로 둔다.
 * anchor·bounds 는 같은 기준(화면)의 가로 좌표이고, left 는 버튼 왼쪽 끝 기준 이동 값이다
 */
export function placeBelowRight(
  anchor: { left: number; right: number },
  bounds: { left: number; right: number },
  popupWidth: number,
): BelowPlacement {
  const boundsWidth = bounds.right - bounds.left
  if (boundsWidth <= popupWidth) {
    return { left: bounds.left - anchor.left, width: boundsWidth }
  }
  const left = Math.min(
    Math.max(anchor.right - popupWidth, bounds.left),
    bounds.right - popupWidth,
  )
  return { left: left - anchor.left, width: popupWidth }
}
