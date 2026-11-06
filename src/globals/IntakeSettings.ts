import type { GlobalConfig } from "payload";

import { activeStaffOnly } from "../collections/staff-access";

// 접수 마감 스위치(PRD 12-1, F013·F027 부분). 1차에는 isOpen 하나만 둔다.
// 공개 화면은 서버 코드가 overrideAccess 로 읽으므로 REST·GraphQL 읽기는 막는다.
// 바꾸기는 로그인한 활성 직원만이다(비활성 계정은 거부, Task 015).
export const IntakeSettings: GlobalConfig = {
  slug: "intake-settings",
  access: {
    read: () => false,
    update: activeStaffOnly,
  },
  admin: { hidden: true },
  graphQL: false,
  fields: [
    {
      name: "isOpen",
      type: "checkbox",
      required: true,
      defaultValue: true,
    },
  ],
};
