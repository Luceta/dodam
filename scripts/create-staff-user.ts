// 직원 계정 만들기(서버 스크립트). 평소에는 원장 전용 "직원 계정" 화면(/admin/staff)에서 만들고,
// 이 스크립트는 첫 원장 계정을 화면 없이 미리 만들거나 화면을 쓸 수 없을 때 쓴다.
// 실행: STAFF_EMAIL=… STAFF_NAME=… STAFF_ROLE=staff STAFF_PASSWORD=… pnpm payload run scripts/create-staff-user.ts
// - 비밀번호는 환경변수로만 받고 출력·파일에 남기지 않는다. 셸 기록에 남지 않게 입력 방법은 실행하는 사람이 정한다.
// - 첫 비밀번호를 어떻게 전달할지는 확인 필요 2·13번이다. 첫 로그인 뒤 본인 계정 화면에서 바꾸게 안내한다.
// - Payload CLI 의 undici "Illegal constructor" 문제는 package.json "type": "module" 로 해결했다(docs/environment.md).
import config from "@payload-config";
import { getPayload } from "payload";

import { createStaffUser, staffRoles, type StaffRole } from "../src/lib/staff";

async function main() {
  const payload = await getPayload({ config });
  const result = await createStaffUser(payload, {
    email: process.env.STAFF_EMAIL ?? "",
    name: process.env.STAFF_NAME ?? "",
    role: (process.env.STAFF_ROLE?.trim() || "staff") as StaffRole,
    password: process.env.STAFF_PASSWORD ?? "",
  });
  const messages = {
    created: "계정을 만들었습니다.",
    exists: "같은 이메일의 계정이 이미 있습니다. 새로 만들지 않았습니다.",
    invalid: `STAFF_EMAIL·STAFF_NAME·STAFF_ROLE(${staffRoles.join("/")})·STAFF_PASSWORD(10자 이상)를 확인하세요.`,
  };
  console.log(messages[result]);
  process.exit(result === "created" ? 0 : 1);
}

// payload run 은 모듈을 불러온 뒤 끝나므로 작업이 끝날 때까지 기다린다
await main();
