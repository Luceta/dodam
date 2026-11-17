import type { GlobalConfig } from "payload";

import {
  contentGlobalAccess,
  namedLinksField,
} from "../collections/content-fields";
import { httpsUrlValidate } from "../collections/content-validation";
import { directorOrManagerOnly } from "../collections/staff-access";
import { revalidateGlobalHook } from "../lib/content/revalidate";

// 병원 기본정보(PRD 12-2 clinic-info, F001·F011·F014·F016). 필드는 types.ts 의 ClinicInfo 와 같다.
// 수정은 원장·관리자만(PRD 16장 잠정값). 관리 화면은 아직 없다. 링크는 https 만 받고, 저장하면 캐시 태그를 만료한다.
export const ClinicInfo: GlobalConfig = {
  slug: "clinic-info",
  label: "병원 기본정보",
  admin: { hidden: true },
  access: contentGlobalAccess(directorOrManagerOnly),
  hooks: { afterChange: [revalidateGlobalHook("clinic-info")] },
  fields: [
    // 도담정신건강의학과 / 도담마음성장연구소
    {
      name: "clinicNames",
      label: "기관명",
      type: "text",
      hasMany: true,
      required: true,
    },
    { name: "phone", label: "전화", type: "text", required: true },
    { name: "address", label: "주소", type: "text", required: true },
    {
      // 지도 중심 좌표. 주소를 바꾸면 같이 바꾼다. point 필드는 PostGIS 가 필요해 숫자 둘로 둔다
      name: "mapPosition",
      label: "지도 좌표",
      type: "group",
      fields: [
        { name: "lat", label: "위도", type: "number", required: true },
        { name: "lng", label: "경도", type: "number", required: true },
      ],
    },
    { name: "transit", label: "교통 안내", type: "textarea", required: true },
    { name: "parking", label: "주차 안내", type: "textarea", required: true },
    namedLinksField("kakaoChannels", "카카오톡 채널"),
    namedLinksField("snsLinks", "SNS 링크"),
    {
      name: "blogRssUrl",
      label: "블로그 RSS 주소",
      type: "text",
      required: true,
      validate: httpsUrlValidate,
    },
    // 비면 공개 화면이 지도 앱 버튼을 숨긴다
    namedLinksField("mapLinks", "지도 앱 링크"),
    { name: "footerText", label: "꼬리말 문구", type: "text", required: true },
    // 값은 확인 필요 16번
    { name: "representative", label: "대표자", type: "text" },
    {
      name: "businessRegistrationNumber",
      label: "사업자등록번호",
      type: "text",
    },
  ],
};
