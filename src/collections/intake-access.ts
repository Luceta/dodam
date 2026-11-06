import type { CollectionConfig } from 'payload'

// 초진 접수 데이터 컬렉션의 공통 잠금(PRD 13-1).
// Payload 는 컬렉션마다 REST·GraphQL 을 자동으로 열고 admin.hidden 은 메뉴만 숨긴다.
// 그래서 access 를 전부 false 로 막고 GraphQL 을 끄고 메뉴에서도 숨긴다.
// 읽고 쓰는 입구는 검사를 마친 서버 코드뿐이고, 그 코드가 Local API 를 overrideAccess: true 로 부른다.
export const lockedCollection = {
  access: {
    read: () => false,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  admin: { hidden: true },
  graphQL: false,
} satisfies Pick<CollectionConfig, 'access' | 'admin' | 'graphQL'>
