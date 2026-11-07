import { APIError, type CollectionConfig } from 'payload'

import { initialAccountFields } from '../lib/staff'
import { isActiveStaff } from './staff-access'

// 직원 계정(PRD 12-1 users, F020 1차 부분).
// - 첫 계정은 Payload 가입 화면에서 만들고, 항상 활성 원장이 된다(사용자 결정 2026-11-07).
// - 그 뒤 계정은 원장 전용 "관리자 계정" 화면(/admin/staff)이나 서버 스크립트(scripts/create-staff-user.ts)로 만든다.
//   원장이 관리자를 정해 계정을 만들고, 그만두면 계정을 지운다(열람 기록에는 이름·이메일이 남는다). 컬렉션 접근 규칙은 그대로 막아 두고, 그 화면의 서버 액션이 원장인지 확인한 뒤 만들고 지운다.
// - 역할·활성 여부는 가입 화면과 본인 계정 화면에 보이지 않는다. 본인 계정 화면에서는 비밀번호만 바꿀 수 있다.
// - 비활성 계정은 로그인할 수 없고, 이미 받은 토큰으로도 관리자 화면·API 를 쓸 수 없다(staff-access.ts).
// - 로그인 실패 잠금 값은 확인 필요 2번의 이전PRD 잠정값(5번 실패 15분 잠금)이다.
const readOnlyInAdmin = { create: () => false, update: () => false }

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    // 메뉴에서 숨긴다(PRD 13-3: 직원에게 보이는 메뉴는 초진접수 조회와 마감 스위치뿐). 본인 계정 화면은 그대로 열린다
    hidden: true,
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 7200,
  },
  access: {
    admin: ({ req }) => isActiveStaff(req.user),
    // 본인 계정만 읽고, 본인만 고친다(비밀번호 변경). 만들기·지우기는 막는다
    read: ({ req }) =>
      isActiveStaff(req.user) ? { id: { equals: req.user?.id } } : false,
    create: () => false,
    update: ({ req, id }) =>
      isActiveStaff(req.user) && String(req.user?.id) === String(id),
    delete: () => false,
    unlock: () => false,
  },
  hooks: {
    // 만들 때 활성으로 고정하고, 첫 계정이면 원장으로 만든다(가입 화면에는 역할·활성 칸이 없다)
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        const { totalDocs } = await req.payload.count({
          collection: 'users',
          overrideAccess: true,
          req,
        })
        return { ...data, ...initialAccountFields(totalDocs) }
      },
    ],
    beforeLogin: [
      ({ user }) => {
        if (user?.isActive === false) {
          throw new APIError('사용할 수 없는 계정입니다.', 403)
        }
      },
    ],
  },
  fields: [
    // email 은 기본 필드다
    { name: 'name', type: 'text', access: readOnlyInAdmin },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'staff',
      // 1차 기능에는 차이가 없다. 2차 메뉴 제한용이다
      options: [
        { label: '원장', value: 'director' },
        { label: '관리자', value: 'manager' },
        { label: '직원', value: 'staff' },
      ],
      access: readOnlyInAdmin,
      admin: { hidden: true },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      required: true,
      defaultValue: true,
      access: readOnlyInAdmin,
      admin: { hidden: true },
    },
  ],
}
