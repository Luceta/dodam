import type { GlobalConfig } from "payload";

import { contentGlobalAccess } from "../collections/content-fields";
import { directorOrManagerOnly } from "../collections/staff-access";
import { revalidateGlobalHook } from "../lib/content/revalidate";

// 치료 프로그램(PRD 12-2 treatment-programs, F009). 필드는 types.ts 의 TreatmentProgram 과 같다(번호는 저장하지 않는다).
// 목록 순서가 표시 순서이고 번호(01~)는 그 순서에서 만든다. 관리 화면은 사진과 이름·설명·"이런 분께"를 고치고
// (사용자 요청 2026-11-15) 프로그램을 더하거나 뺀다(사용자 승인 2026-12-23, 새 것은 맨 뒤, 하나 이상). 사진 설명 글(alt)은 media 에 필수로 있다.
// 수정은 원장·관리자(PRD 16장, 다른 콘텐츠와 같다). 저장하면 캐시 태그를 만료한다(사진 자체를 바꾸면 media 훅이 만료).
export const TreatmentPrograms: GlobalConfig = {
  slug: "treatment-programs",
  label: "치료 프로그램",
  admin: { hidden: true },
  access: contentGlobalAccess(directorOrManagerOnly),
  hooks: { afterChange: [revalidateGlobalHook("treatment-programs")] },
  fields: [
    {
      name: "items",
      label: "프로그램",
      type: "array",
      fields: [
        {
          name: "photo",
          label: "사진",
          type: "upload",
          relationTo: "media",
          required: true,
        },
        { name: "name", label: "이름", type: "text", required: true },
        {
          name: "description",
          label: "설명",
          type: "textarea",
          required: true,
        },
        // 비우면 공개 화면에 "이런 분께" 줄이 없다(01 브레인맵 기반 평가는 원문에 대상이 없다)
        { name: "target", label: "이런 분께", type: "text" },
      ],
    },
  ],
};
