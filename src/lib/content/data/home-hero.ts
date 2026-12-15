// 홈 첫 화면 제목·설명 코드 데이터(PRD 11-1 홈 2번).
// 원장·관리자가 관리 화면(/admin/home)에서 고친다(home-hero, 사용자 요청 2026-12-15). 여기 값은 DB 가 비어 있을 때 쓰는 기본값이다
// (payload-source.ts toHomeHero). 설명 한 줄은 와이어프레임 HomeJFix 문구이고 병원 확인이 필요하다(확인 필요 27번).
import type { HomeHero } from "@/lib/content/types"

export const homeHero: HomeHero = {
  titleLines: ["전문의 3인이", "함께 진료합니다"],
  description:
    "약물치료 외에도 인지행동치료와 뉴로모듈레이션 등 전문치료를 함께 찾습니다.",
}
