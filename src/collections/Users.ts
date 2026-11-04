import { APIError, type CollectionConfig } from 'payload'

import { isActiveStaff } from './staff-access'

// 직원 계정(PRD 12-1 users, F020 1차 부분). 1차에는 계정 관리 화면이 없다.
// - 계정은 서버 스크립트(scripts/create-staff-user.ts)로 미리 만든다. 관리자 화면에서는 만들거나 지울 수 없다.
// - 본인 계정 화면에서 비밀번호만 바꿀 수 있다. 이름·역할·활성 여부는 화면에서 바꿀 수 없다.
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
    },
    {
      name: 'isActive',
      type: 'checkbox',
      required: true,
      defaultValue: true,
      access: readOnlyInAdmin,
    },
  ],
}
