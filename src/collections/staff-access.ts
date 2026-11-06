import type { Access, PayloadRequest } from 'payload'

// 직원 계정 접근 검사(PRD 10장, 13-3). 로그인 토큰은 기본 7200초 유효해 비활성화만으로는 세션이 끊기지 않으므로,
// 모든 접근 함수와 access.admin 에서 isActive 를 다시 본다. Payload 는 요청마다 계정을 DB 에서 다시 읽는다.
export function isActiveStaff(user: PayloadRequest['user']): boolean {
  return Boolean(user && user.collection === 'users' && user.isActive !== false)
}

export const activeStaffOnly: Access = ({ req }) => isActiveStaff(req.user)
