import type { FacilityZone } from "@/lib/content/types"

import type { AdminFacilityPhoto, AdminFacilityZone } from "./content-types"
import { checkMediaFile } from "./media-upload"

// 내부시설 화면(content-facilities.tsx)의 목록 편집 순수 함수(Task 024-2). 화면 상태를 바꾸지 않고 새 배열을 돌려준다.

/** 구역 목록 끝에 사진을 붙인다 */
export function appendFacilityPhoto(
  zones: readonly AdminFacilityZone[],
  zone: FacilityZone,
  photo: AdminFacilityPhoto,
): AdminFacilityZone[] {
  return zones.map((entry) =>
    entry.zone === zone
      ? { ...entry, photos: [...entry.photos, photo] }
      : entry,
  )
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
 * 같은 구역의 다음 사진 → 앞 사진 → 그 구역의 "+ 추가" 순서
 */
export function focusAfterRemove(
  zones: readonly AdminFacilityZone[],
  id: string,
): { kind: "photo"; id: string } | { kind: "add"; zone: FacilityZone } | null {
  for (const { zone, photos } of zones) {
    const index = photos.findIndex((photo) => photo.id === id)
    if (index === -1) continue
    const next = photos[index + 1] ?? photos[index - 1]
    return next ? { kind: "photo", id: next.id } : { kind: "add", zone }
  }
  return null
}

/**
 * 저장할 목록(saveFacilityGallery 입력). 구역 순서 → 구역 안 순서로 펼친다.
 * media 관계가 빈 사진(사진 문서가 지워진 경우)은 저장할 수 없어 뺀다
 */
export function toFacilityGalleryItems(
  zones: readonly AdminFacilityZone[],
): { mediaId: number; caption: string; zone: FacilityZone }[] {
  return zones.flatMap(({ zone, photos }) =>
    photos.flatMap(({ mediaId, caption }) =>
      mediaId == null ? [] : [{ mediaId, caption, zone }],
    ),
  )
}

export type FacilityPhotoField = "file" | "caption"
export type FacilityPhotoErrors = Partial<Record<FacilityPhotoField, string>>

export const captionRequiredMessage = "캡션을 입력해 주세요."

/**
 * 사진 추가 입력 창의 값 검사: 사진 선택 + 캡션(필수) 두 칸.
 * 캡션은 facility-gallery 스키마에서 필수이고, media 의 사진 설명 글(alt, 필수)도 캡션 값으로 채워 올린다
 * (사용자 결정 2026-11-14: 화면 낭독기용 칸을 따로 두지 않는다). 그래서 캡션이 비면 둘 다 비게 되어 막는다
 */
export function checkFacilityPhotoInput({
  file,
  caption,
}: {
  file: { type: string } | null | undefined
  caption: string
}): FacilityPhotoErrors {
  const errors: FacilityPhotoErrors = {}
  const fileProblem = checkMediaFile(file)
  if (fileProblem) errors.file = fileProblem
  if (!caption.trim()) errors.caption = captionRequiredMessage
  return errors
}

export type BelowPlacement = { left: number; width: number }

/**
 * "+ 추가" 타일 바로 아래에 둘 입력 창의 가로 자리를 정한다. 창은 모든 폭에서 타일 아래에 뜬다.
 * 옆에 띄우면 첫 열·마지막 열 타일에서 방향이 바뀌어 일관되지 않았다(디자인 리뷰).
 * - 창 왼쪽 끝을 타일 왼쪽 끝에 맞추고, 구역 오른쪽 끝을 넘으면 넘는 만큼만 왼쪽으로 민다(왼쪽으로 뒤집지 않는다).
 * - 구역에 타일 하나와 창이 나란히 들어갈 폭도 없으면(좁은 화면의 2열 격자) 구역 폭 전체로 둔다.
 * tile·bounds 는 같은 기준(화면)의 가로 좌표다. bounds 는 창이 넘지 말아야 할 구역(사진 격자가 있는 구역)이다.
 * left 는 타일 왼쪽 끝 기준 이동 값이다
 */
export function placeBelow(
  tile: { left: number; right: number },
  bounds: { left: number; right: number },
  popupWidth: number,
): BelowPlacement {
  const boundsWidth = bounds.right - bounds.left
  if (boundsWidth < popupWidth + (tile.right - tile.left)) {
    return { left: bounds.left - tile.left, width: boundsWidth }
  }
  return {
    left: Math.min(0, bounds.right - tile.left - popupWidth),
    width: popupWidth,
  }
}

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
