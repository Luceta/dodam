import type { PayloadRequest } from "payload"

import { hasStaffRole } from "@/collections/staff-access"
import type { StaffRole } from "@/lib/staff"

// 2차 콘텐츠 관리 화면별 역할(PRD 16장 잠정값, 확인 필요 42·58번). 컬렉션·Global 접근 규칙과 같게 둔다:
// - 내부시설: facility-gallery 수정 = 원장·관리자(directorOrManagerOnly, 사용자 확정 2026-11-14)
// - 의료진·상담진: staff-members 수정 = 원장·관리자(directorOrManagerOnly)
// - 치료 프로그램: treatment-programs 수정 = 원장·관리자(directorOrManagerOnly, 다른 콘텐츠와 같다)
// - 자주 묻는 질문: faqs 수정 = 원장·관리자(directorOrManagerOnly, 잠정)
// - 홈 첫 화면: home-hero 수정 = 원장·관리자(directorOrManagerOnly, 다른 콘텐츠와 같다)
// - 홈 사진: banners 수정 = 원장·관리자(directorOrManagerOnly, PRD 16장)
// - 진료시간: clinic-hours 수정 = 원장·관리자(directorOrManagerOnly, PRD 16장)
// 뷰(주소 직접 입력 포함)·사이드바·저장 Server Action 이 모두 이 표로 판정한다. 같은지 content-roles.test.ts 가 본다.
export const contentScreenRoles = {
  home: ["director", "manager"],
  banners: ["director", "manager"],
  hours: ["director", "manager"],
  facilities: ["director", "manager"],
  doctors: ["director", "manager"],
  counselors: ["director", "manager"],
  programs: ["director", "manager"],
  faq: ["director", "manager"],
} as const satisfies Record<string, readonly StaffRole[]>

export type ContentScreen = keyof typeof contentScreenRoles

/** 로그인한 활성 계정이고 이 화면을 쓸 수 있는 역할인지 */
export function canUseContentScreen(
  user: PayloadRequest["user"],
  screen: ContentScreen,
): boolean {
  return hasStaffRole(user, contentScreenRoles[screen])
}
