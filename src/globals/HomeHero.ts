import type { GlobalConfig } from "payload";

import { contentGlobalAccess } from "../collections/content-fields";
import { directorOrManagerOnly } from "../collections/staff-access";
import { revalidateGlobalHook } from "../lib/content/revalidate";

// 홈 첫 화면 제목·설명(PRD 11-1 홈 2번, 확인 필요 27번). 필드는 types.ts 의 HomeHero 와 같다(제목은 줄바꿈으로 나눈 한 칸).
// 관리 화면(/admin/home)에서 원장·관리자가 고친다(사용자 요청 2026-12-15: 첫 화면 문구를 어드민에서 바꾸기).
// 칸은 비어 있을 수 있다. 비어 있으면 공개 화면이 코드 기본 문구를 쓴다(lib/content/data/home-hero.ts).
// 저장하면 캐시 태그를 만료한다.
export const HomeHero: GlobalConfig = {
  slug: "home-hero",
  label: "홈 첫 화면",
  admin: { hidden: true },
  access: contentGlobalAccess(directorOrManagerOnly),
  hooks: { afterChange: [revalidateGlobalHook("home-hero")] },
  fields: [
    // 줄을 바꾸면 공개 화면에서도 줄이 바뀐다(최대 3줄, content-input.ts parseHomeHero)
    { name: "title", label: "제목", type: "textarea" },
    { name: "description", label: "설명", type: "textarea" },
  ],
};
