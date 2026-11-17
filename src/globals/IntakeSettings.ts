import type { GlobalConfig } from "payload";

import { activeStaffOnly } from "../collections/staff-access";
import { revalidateGlobalHook } from "../lib/content/revalidate";

// 접수 마감 스위치와 다음 접수 일시·마감 안내문(PRD 12-1, F013·F027).
// - isOpen: 접수 열림·마감. 공개 화면은 요청마다 읽는다(lib/intake/settings.ts).
// - nextOpenAt·closedNotice: 직원이 관리자 초진접수 화면에서 고친다(사용자 결정 2026-11-14: 2개월마다 바뀌어
//   코드 고정으로는 운영할 수 없다). 공개 화면은 캐시된 getIntakeCopy 로 읽고, 저장하면 훅이 캐시 태그를 비운다.
//   비어 있으면 코드 기본값을 쓴다(lib/content/data/intake-copy.ts).
// 공개 화면은 서버 코드가 overrideAccess 로 읽으므로 REST·GraphQL 읽기는 막는다.
// 바꾸기는 로그인한 활성 직원만이다(비활성 계정은 거부, Task 015). 초진접수 열기·닫기와 같은 권한이다(PRD 16장).
export const IntakeSettings: GlobalConfig = {
  slug: "intake-settings",
  access: {
    read: () => false,
    update: activeStaffOnly,
  },
  admin: { hidden: true },
  graphQL: false,
  hooks: {
    afterChange: [revalidateGlobalHook("intake-settings")],
  },
  fields: [
    {
      name: "isOpen",
      type: "checkbox",
      required: true,
      defaultValue: true,
    },
    // UTC 로 저장하고 표시·비교할 때만 한국 시각으로 바꾼다
    { name: "nextOpenAt", type: "date" },
    { name: "closedNotice", type: "textarea" },
  ],
};
