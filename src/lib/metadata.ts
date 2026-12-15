// 공개 페이지 메타데이터(PRD F015) 공통 값과 도우미.
// Next 는 레이아웃·페이지의 metadata 를 얕게 합친다. 페이지가 openGraph 를 정하면 레이아웃의 openGraph 가
// 통째로 바뀌어 siteName·locale·이미지가 빠진다(next 문서 generate-metadata.md "Merging").
// 그래서 페이지는 pageMetadata() 로 공통 openGraph 를 다시 넣는다.
import type { Metadata } from "next"

import { hoursSummaryLine } from "@/lib/content/hours"
import type {
  ClinicHours,
  ClinicInfo,
  HomeHero,
  StaffMember,
} from "@/lib/content/types"

/** 문서 제목 끝에 붙는 사이트명. 404 제목(not-found-content.tsx)과 같은 이름이다 */
export const SITE_NAME = "도담정신건강의학과"

/** 문서 제목 형식. 레이아웃 title.template 과 og:title 이 같이 쓴다 */
export const titleWithSiteName = (title: string) => `${title} — ${SITE_NAME}`

// 공유 이미지: 홈 첫 사진(public/images/home/1.jpg, 1600x907, banners.ts 1번 "접수대").
// 사진을 바꾸면 크기도 같이 고친다
const shareImage = {
  url: "/images/home/1.jpg",
  width: 1600,
  height: 907,
  alt: `${SITE_NAME} 접수대 사진`,
}

/** 모든 공개 페이지의 공통 openGraph. 상대 주소는 레이아웃 metadataBase 로 절대 주소가 된다 */
export const baseOpenGraph = {
  siteName: SITE_NAME,
  locale: "ko_KR",
  type: "website",
  images: [shareImage],
} satisfies Metadata["openGraph"]

type PageMetadataInput = {
  /** 문서 제목(사이트명 제외). 레이아웃 템플릿이 " — 도담정신건강의학과" 를 붙인다. 홈은 비운다 */
  title?: string
  description: string
  /** canonical·og:url 경로. 예: "/doctors/1" */
  path: string
  /** 공지처럼 type·게시일을 더할 때 */
  openGraph?: Metadata["openGraph"]
  robots?: Metadata["robots"]
}

/** 페이지별 title·description·canonical·openGraph 를 한 번에 만든다 */
export function pageMetadata({
  title,
  description,
  path,
  openGraph,
  robots,
}: PageMetadataInput): Metadata {
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      ...baseOpenGraph,
      title: title ? titleWithSiteName(title) : SITE_NAME,
      description,
      url: path,
      ...openGraph,
    } as Metadata["openGraph"],
    twitter: {
      card: "summary_large_image",
      title: title ? titleWithSiteName(title) : SITE_NAME,
      description,
      images: [shareImage],
    },
    ...(robots ? { robots } : {}),
  }
}

/** 검색 결과에 올리지 않을 페이지(초진 접수 글쓰기·글 보기·수정, 팔레트 비교). 링크는 따라가게 둔다 */
export const noIndexRobots = {
  index: false,
  follow: true,
} satisfies Metadata["robots"]

/** 줄바꿈·연속 공백을 한 칸으로 줄이고 max 자 안으로 자른다(설명 문구용) */
export function excerpt(text: string, max = 120): string {
  const flat = text.replace(/\s+/g, " ").trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

/**
 * 홈·사이트 기본 설명. 홈 첫 화면 제목(getHomeHero, PRD 11-1 홈 2번) + 주소·진료시간·대표전화.
 * 제목은 관리자 홈 첫 화면에서 고치므로 줄을 한 문장으로 이어 따라간다(사용자 요청 2026-12-15).
 * 홈 첫 화면의 설명 한 줄은 병원 확인 전 문구(확인 필요 27번)라 넣지 않는다
 */
export function clinicDescription(
  info: ClinicInfo,
  hours: ClinicHours,
  hero: HomeHero,
) {
  const title = hero.titleLines.join(" ")
  const sentence = /[.?!]$/.test(title) ? title : `${title}.`
  return `${sentence} ${info.address} · ${hoursSummaryLine(hours)} · 대표전화 ${info.phone}`
}

/** 상담진 설명: 이름·직함 · 연구소명 · 상담 요일(staff-members.ts, 상담진 화면의 연구소 이름 줄과 같다) */
export function counselorDescription(member: StaffMember, info: ClinicInfo) {
  return [
    `${member.name} ${member.title}`,
    info.clinicNames[1],
    member.schedule ?? member.summary,
  ].join(" · ")
}

/** 공지 목록 소개 문장(notices/page.tsx 머리 문구와 같다) */
export const noticesDescription =
  "병원 운영·휴진 안내를 올립니다. 초진 접수 공지는 초진 접수 게시판 위에 있습니다."
