import type { GlobalConfig } from "payload";

import { contentGlobalAccess } from "../collections/content-fields";
import { directorOrManagerOnly } from "../collections/staff-access";
import { revalidateGlobalHook } from "../lib/content/revalidate";

// 내부시설 사진(PRD 12-2 facility-gallery, F010). 필드는 types.ts 의 FacilityGallery 와 같다.
// 목록 순서가 표시 순서이고, 사진이 0장인 구역은 공개 화면이 탭째 숨긴다. 설명 글(alt)은 media 에 필수로 있다.
// 수정은 원장·관리자(PRD 16장, 사용자 확정 2026-11-14 23-2 확정 30). 저장하면 캐시 태그를 만료한다(사진 자체를 바꾸면 media 훅이 만료).
export const FacilityGallery: GlobalConfig = {
  slug: "facility-gallery",
  label: "내부시설 사진",
  admin: { hidden: true },
  access: contentGlobalAccess(directorOrManagerOnly),
  hooks: { afterChange: [revalidateGlobalHook("facility-gallery")] },
  fields: [
    {
      name: "items",
      label: "사진",
      type: "array",
      fields: [
        {
          name: "photo",
          label: "사진",
          type: "upload",
          relationTo: "media",
          required: true,
        },
        { name: "caption", label: "캡션", type: "text", required: true },
        {
          name: "zone",
          label: "구역",
          type: "select",
          required: true,
          options: [
            { label: "접수·대기실", value: "reception" },
            { label: "진료실", value: "clinicRoom" },
            { label: "검사실", value: "testingRoom" },
            { label: "치료실", value: "therapyRoom" },
            { label: "상담실", value: "counselingRoom" },
          ],
        },
      ],
    },
  ],
};
