import type { GlobalConfig } from "payload";

import {
  contentGlobalAccess,
  kstTimeField,
  weekdayOptions,
} from "../collections/content-fields";
import { validateClinicHours } from "../collections/content-validation";
import { directorOrManagerOnly } from "../collections/staff-access";
import { revalidateGlobalHook } from "../lib/content/revalidate";

// 진료시간(PRD 12-2 clinic-hours, F011·F014). 필드는 types.ts 의 ClinicHours 와 같다.
// 시각은 벽시계 "HH:mm" 문자열이다(KstTime). 기간 휴진은 이 표가 아니라 휴진 데이터가 맡는다.
// 수정은 원장·관리자(PRD 16장, 사용자 확정 2026-11-14 23-2 확정 30). 저장 전에 시각 순서를 검사하고(content-validation.ts), 저장하면 캐시 태그를 만료한다.
export const ClinicHours: GlobalConfig = {
  slug: "clinic-hours",
  label: "진료시간",
  admin: { hidden: true },
  access: contentGlobalAccess(directorOrManagerOnly),
  hooks: {
    beforeChange: [validateClinicHours],
    afterChange: [revalidateGlobalHook("clinic-hours")],
  },
  fields: [
    {
      name: "weekly",
      label: "요일별 진료시간",
      type: "array",
      maxRows: 7,
      fields: [
        {
          name: "day",
          label: "요일",
          type: "select",
          required: true,
          options: weekdayOptions,
        },
        {
          name: "isClosed",
          label: "휴진",
          type: "checkbox",
          required: true,
          defaultValue: false,
        },
        kstTimeField("start", "시작"),
        kstTimeField("end", "종료"),
        // 토요일처럼 점심시간이 없으면 비운다
        kstTimeField("lunchStart", "점심 시작"),
        kstTimeField("lunchEnd", "점심 종료"),
      ],
    },
  ],
};
