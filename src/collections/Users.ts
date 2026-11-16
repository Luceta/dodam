import { APIError, type CollectionConfig, type PayloadRequest } from 'payload'

import { initialAccountFields, wouldRemoveLastDirector } from '../lib/staff'
import { canManageStaffAccounts, isActiveStaff } from './staff-access'

// 직원 계정(PRD 12-1 users, F020 1차 부분).
// - 첫 계정은 Payload 가입 화면에서 만들고, 항상 활성 원장이 된다(사용자 결정 2026-11-07).
// - 그 뒤 계정은 원장 전용 "관리자 계정" 화면(/admin/staff)이나 서버 스크립트(scripts/create-staff-user.ts)로 만든다.
//   원장이 관리자를 정해 계정을 만들고, 그만두면 계정을 지운다(열람 기록에는 이름·이메일이 남는다). 컬렉션 접근 규칙은 그대로 막아 두고, 그 화면의 서버 액션이 원장인지 확인한 뒤 만들고 지운다.
// - 역할·활성 여부는 가입 화면과 본인 계정 화면에 보이지 않는다. 본인 계정 화면에서는 비밀번호만 바꿀 수 있다.
// - 비활성 계정은 로그인할 수 없고, 이미 받은 토큰으로도 관리자 화면·API 를 쓸 수 없다(staff-access.ts).
// - 로그인 실패 잠금 값은 확인 필요 2번의 이전PRD 잠정값(5번 실패 15분 잠금)이다.
// - 역할 바꾸기·임시 비밀번호 정하기는 원장 전용 화면의 서버 액션만 한다(사용자 결정 2026-11-14, PRD 19장).
//   비밀번호 찾기·재설정 요청은 거절한다(메일을 보내지 않는다. 비밀번호를 잊으면 원장이 임시 비밀번호를 정한다).
// - 어떤 경로로든 활성 원장이 0명이 되는 변경·삭제는 아래 훅이 거절한다(서버 액션의 검사와 별개로 한 번 더).
const readOnlyInAdmin = { create: () => false, update: () => false }

const isActiveDirectorDoc = (doc: Record<string, unknown>) =>
  doc.role === 'director' && doc.isActive !== false

/** 대상을 뺀 활성 원장 수. 부르는 쪽의 트랜잭션(req) 안에서 센다 */
async function countOtherActiveDirectors(req: PayloadRequest, id: unknown) {
  const { totalDocs } = await req.payload.count({
    collection: 'users',
    where: {
      role: { equals: 'director' },
      isActive: { not_equals: false },
      id: { not_equals: id },
    },
    overrideAccess: true,
    req,
  })
  return totalDocs
}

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
    // 비밀번호 찾기·재설정은 쓰지 않는다. 메일 어댑터가 없어 재설정 링크가 서버 로그에 남지 않게, 계정이 있는지와 상관없이 같은 문구로 거절한다
    beforeOperation: [
      ({ operation }) => {
        if (operation === 'forgotPassword' || operation === 'resetPassword') {
          throw new APIError('비밀번호 재설정은 원장에게 요청해 주세요.', 403)
        }
      },
    ],
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        // 만들 때 활성으로 고정하고, 첫 계정이면 원장으로 만든다(가입 화면에는 역할·활성 칸이 없다)
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({
            collection: 'users',
            overrideAccess: true,
            req,
          })
          return { ...data, ...initialAccountFields(totalDocs) }
        }
        // 고칠 때: 활성 원장이 원장이 아니게 되거나 비활성이 되면 원장이 0명이 되지 않는지 본다
        if (originalDoc && isActiveDirectorDoc(originalDoc)) {
          const next = {
            role: data.role ?? originalDoc.role,
            isActive: data.isActive ?? originalDoc.isActive,
          }
          if (
            !isActiveDirectorDoc(next) &&
            wouldRemoveLastDirector({
              wasActiveDirector: true,
              staysActiveDirector: false,
              activeDirectorCount:
                (await countOtherActiveDirectors(req, originalDoc.id)) + 1,
            })
          ) {
            throw new APIError('원장 계정이 하나뿐이라 바꿀 수 없습니다.', 400)
          }
        }
        return data
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        // 없으면 던지지 않고 null(던지면 Payload 가 트랜잭션을 끝내 뒤의 삭제가 트랜잭션 밖에서 저장된다)
        const target = await req.payload.findByID({
          collection: 'users',
          id,
          overrideAccess: true,
          depth: 0,
          disableErrors: true,
          req,
        })
        if (
          target &&
          wouldRemoveLastDirector({
            wasActiveDirector: isActiveDirectorDoc(target),
            staysActiveDirector: false,
            activeDirectorCount:
              (await countOtherActiveDirectors(req, target.id)) + 1,
          })
        ) {
          throw new APIError('원장 계정이 하나뿐이라 지울 수 없습니다.', 400)
        }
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
      // 역할별 메뉴·쓰기 권한(PRD 16장). 새 계정·역할 변경에서 원장이 셋 중 하나를 고른다(사용자 요청 2026-11-16)
      options: [
        { label: '원장', value: 'director' },
        { label: '관리자', value: 'manager' },
        { label: '직원', value: 'staff' },
      ],
      // 활성 원장만, 본인이 아닌 계정의 역할을 바꾼다. 컬렉션 update 가 본인 계정만 열려 있어
      // REST·계정 화면으로는 바뀌지 않고, 원장 서버 액션(actions.ts changeStaffRole)이 원장인지 확인한 뒤 바꾼다
      access: {
        create: () => false,
        update: ({ req, id }) =>
          canManageStaffAccounts(req.user) &&
          String(req.user?.id) !== String(id),
      },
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
