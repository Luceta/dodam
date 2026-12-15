// ContentProvider 의 구현(PRD 12-2, 13-5). 2차(Task 023-5)부터 Payload Local API 로 읽는다.
// 규약은 provider.ts 머리 주석을 따른다. 모든 함수는 "use cache" + cacheLife("max") + contentTags 의 cacheTag 다.
// 같은 태그를 Payload 저장·삭제 훅(revalidate.ts)이 즉시 만료해 저장 뒤 첫 새로고침에 반영된다. 화면 코드는 그대로다.
// 조회·변환은 payload-source.ts 가 한다(1차와 같은 거르기·순서, media → { src, alt }).
// Payload 에 컬렉션이 없는 휴진(closures)·초진 접수 문구(intake-copy)는 1차 코드 데이터를 그대로 읽는다(사용자 확정 2026-11-14).
// 함수 안에서 new Date()·cookies()·headers() 를 쓰지 않는다. 현재 시각 비교는 부르는 쪽이 요청 시점에 한다.
// 빌드 때 generateStaticParams·정적 셸이 이 함수로 DB 를 읽는다(빌드 때 DB 접속 허용, 사용자 확정 2026-11-14).
import { cacheLife, cacheTag } from "next/cache"

import { closures } from "./data/closures"
import { getContentPayload } from "./payload-client"
import {
  readActivePopups,
  readBanners,
  readBooks,
  readClinicHours,
  readClinicInfo,
  readFacilityGallery,
  readFaqs,
  readHomeHero,
  readIntakeCopy,
  readPublishedNoticeById,
  readPublishedNotices,
  readStaffMembers,
  readTreatmentPrograms,
} from "./payload-source"
import type { ContentProvider } from "./provider"
import { contentTags } from "./tags"
import type { NoticeId } from "./types"

/** 공개 대상(isVisible)인 의료진·상담진, 표시 순서대로 */
export async function getStaffMembers() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.staffMembers)
  return readStaffMembers(await getContentPayload())
}

export async function getBooks() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.books)
  return readBooks(await getContentPayload())
}

/** 게시 상태 공지만. 초안은 내보내지 않는다 */
export async function getNotices() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.notices)
  return readPublishedNotices(await getContentPayload())
}

export async function getNoticeById(id: NoticeId) {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.notices)
  return readPublishedNoticeById(await getContentPayload(), id)
}

/** 공개 대상(isVisible)인 홈 사진, 표시 순서대로 */
export async function getBanners() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.banners)
  return readBanners(await getContentPayload())
}

/** 켜진 팝업, 우선순위 순서대로. 노출 기간은 부르는 쪽이 요청 시점에 거른다 */
export async function getPopups() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.popups)
  return readActivePopups(await getContentPayload())
}

/** 코드 데이터(Payload 컬렉션 없음, ROADMAP 범위 밖 54번) */
export async function getClosures() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.closures)
  return closures
}

export async function getClinicHours() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.clinicHours)
  return readClinicHours(await getContentPayload())
}

export async function getClinicInfo() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.clinicInfo)
  return readClinicInfo(await getContentPayload())
}

export async function getFacilityGallery() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.facilityGallery)
  return readFacilityGallery(await getContentPayload())
}

/** 치료 프로그램, 표시 순서대로(번호 01~ 포함). 직원이 관리 화면에서 사진·내용을 고친다 */
export async function getTreatmentPrograms() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.treatmentPrograms)
  return readTreatmentPrograms(await getContentPayload())
}

/** 홈 첫 화면 제목·설명. 원장·관리자가 관리 화면(/admin/home)에서 고치고, 비어 있으면 코드 기본 문구 */
export async function getHomeHero() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.homeHero)
  return readHomeHero(await getContentPayload())
}

/**
 * 초진 접수 문구. 다음 접수 일시·마감 안내문은 intake-settings 에서(직원이 관리자 초진접수 화면에서 고침),
 * 나머지는 코드 데이터에서 읽는다. 저장하면 intake-settings 훅이 태그를 비운다(revalidate.ts).
 * 지난 다음 접수 일시는 여기서 거르지 않는다(캐시 안에서는 현재 시각을 쓰지 않는다). 보여 주는 쪽이 요청 시점에 거른다
 */
export async function getIntakeCopy() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.intakeCopy)
  return readIntakeCopy(await getContentPayload())
}

export async function getFaqs() {
  "use cache"
  cacheLife("max")
  cacheTag(contentTags.faqs)
  return readFaqs(await getContentPayload())
}

// 계약(provider.ts)을 지키는지 타입으로 확인한다
export const contentProvider = {
  getStaffMembers,
  getBooks,
  getNotices,
  getNoticeById,
  getBanners,
  getPopups,
  getClosures,
  getClinicHours,
  getClinicInfo,
  getFacilityGallery,
  getTreatmentPrograms,
  getHomeHero,
  getIntakeCopy,
  getFaqs,
} satisfies ContentProvider

// 화면이 자주 쓰는 묶음. 캐시는 getStaffMembers 가 맡는다
export async function getDoctors() {
  return (await getStaffMembers()).filter((member) => member.kind === "doctor")
}

export async function getCounselors() {
  return (await getStaffMembers()).filter(
    (member) => member.kind === "counselor",
  )
}
