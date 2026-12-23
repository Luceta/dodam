import type { GlobalConfig } from "payload";

import { contentGlobalAccess } from "../collections/content-fields";
import { directorOrManagerOnly } from "../collections/staff-access";
import { revalidateGlobalHook } from "../lib/content/revalidate";

// 내부시설 사진(PRD 12-2 facility-gallery, F010). 필드는 types.ts 의 FacilityGallery 와 같다.
// 시설(공개 화면의 탭)을 관리자가 추가·삭제·이름 고치기 한다(사용자 승인 2026-12-23). 그래서 구역을 고정 select 대신
// 시설 목록(zones) 안에 사진 목록(photos)을 넣는 꼴로 둔다. 시설을 지우면 그 사진 줄도 함께 빠진다(사진 media 는 남는다).
// 시설 목록 순서가 탭 순서, 시설 안 사진 목록 순서가 사진 순서다. 사진이 0장인 시설은 공개 화면이 탭째 숨긴다.
// 이름 다듬기·길이·중복 검사는 관리 화면 저장(content-input.ts parseFacilityZones)이 한다. 설명 글(alt)은 media 에 필수로 있다.
// 수정은 원장·관리자(PRD 16장, 사용자 확정 2026-11-14 23-2 확정 30). 저장하면 캐시 태그를 만료한다(사진 자체를 바꾸면 media 훅이 만료).
export const FacilityGallery: GlobalConfig = {
  slug: "facility-gallery",
  label: "내부시설 사진",
  admin: { hidden: true },
  access: contentGlobalAccess(directorOrManagerOnly),
  hooks: { afterChange: [revalidateGlobalHook("facility-gallery")] },
  fields: [
    {
      name: "zones",
      label: "시설",
      type: "array",
      fields: [
        { name: "name", label: "시설 이름", type: "text", required: true },
        {
          name: "photos",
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
            // 캡션은 비워도 된다(사용자 승인 2026-12-23). 공개 화면은 캡션이 있을 때만 사진 아래에 보여 준다
            { name: "caption", label: "캡션", type: "text", required: false },
          ],
        },
      ],
    },
  ],
};
