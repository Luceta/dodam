import type { Access, GlobalConfig } from "payload";

import { isActiveStaff } from "../collections/staff-access";

// 검색 등록 설정(PRD F015, 사용자 결정: 소유 확인 코드는 관리자 화면에서 넣는다).
// 구글 Search Console·네이버 서치어드바이저의 HTML 태그 방식 content 값만 저장한다.
// 입력·저장은 원장 전용 화면 /admin/search 의 Server Action 이 한다(src/components/admin/actions.ts).
// 공개 화면은 서버 코드가 overrideAccess 로 읽으므로 REST·GraphQL 읽기는 막는다(IntakeSettings 와 같다).
const activeDirectorOnly: Access = ({ req }) =>
  isActiveStaff(req.user) && req.user?.role === "director";

export const SiteSettings: GlobalConfig = {
  slug: "site-settings",
  access: {
    read: () => false,
    update: activeDirectorOnly,
  },
  admin: { hidden: true },
  graphQL: false,
  fields: [
    { name: "googleVerification", type: "text", maxLength: 200 },
    { name: "naverVerification", type: "text", maxLength: 200 },
  ],
};
