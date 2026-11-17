import type { Access, PayloadRequest } from 'payload'

import type { StaffRole } from '../lib/staff'

// 직원 계정 접근 검사(PRD 10장, 13-3). 로그인 토큰은 기본 7200초 유효해 비활성화만으로는 세션이 끊기지 않으므로,
// 모든 접근 함수와 access.admin 에서 isActive 를 다시 본다. Payload 는 요청마다 계정을 DB 에서 다시 읽는다.
export function isActiveStaff(user: PayloadRequest['user']): boolean {
  return Boolean(user && user.collection === 'users' && user.isActive !== false)
}

export const activeStaffOnly: Access = ({ req }) => isActiveStaff(req.user)

// 2차 역할별 쓰기(PRD 16장 잠정값). 역할 검사 전에 isActive 를 먼저 본다
export function hasStaffRole(
  user: PayloadRequest['user'],
  roles: readonly StaffRole[],
): boolean {
  return (
    isActiveStaff(user) &&
    typeof user?.role === 'string' &&
    roles.includes(user.role as StaffRole)
  )
}

/** 원장·관리자만(의료진·상담진·번역서·병원 기본정보 수정) */
export const directorOrManagerOnly: Access = ({ req }) =>
  hasStaffRole(req.user, ['director', 'manager'])

/**
 * 초진 접수 글 지우기(글마다·전체, 사용자 요청 2026-11-16: Creatorlink 처럼 접수를 마치면 지운다). 원장·관리자만.
 * 직원은 초진접수 조회·처리만 한다(PRD 23-2 확정 30)
 */
export function canDeleteIntake(user: PayloadRequest['user']): boolean {
  return hasStaffRole(user, ['director', 'manager'])
}

/**
 * 계정 추가·삭제·역할 변경·임시 비밀번호 정하기(PRD 16장: 원장만). 관리자 계정 화면·메뉴·서버 액션·role 필드 규칙이 함께 쓴다
 */
export function canManageStaffAccounts(user: PayloadRequest['user']): boolean {
  return hasStaffRole(user, ['director'])
}
