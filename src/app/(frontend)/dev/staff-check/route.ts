import { notFound } from "next/navigation";

import { getIntakePayload } from "@/lib/intake/access";
import { createStaffUser } from "@/lib/staff";

// 직원 계정 점검용 개발 전용 주소(Task 015). production 은 404 다.
// 로컬 DB 에 가짜 테스트 계정을 만들고(같은 이메일이면 건너뜀), 비활성 계정 동작을 보려고 한 계정을 비활성으로 둔다.
// 비밀번호는 로컬 점검용 가짜 값이고 응답에 담지 않는다. 계정을 지우는 기능은 없다.
const accounts = [
  { email: "staff-active@example.test", name: "테스트직원", active: true },
  { email: "staff-inactive@example.test", name: "퇴사테스트", active: false },
] as const;

export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production") notFound();
  const password = new URL(request.url).searchParams.get("password") ?? "";
  const payload = await getIntakePayload();
  const results: Record<string, string> = {};
  for (const account of accounts) {
    results[account.email] = await createStaffUser(payload, {
      email: account.email,
      name: account.name,
      role: "staff",
      password,
    });
    await payload.update({
      collection: "users",
      where: { email: { equals: account.email } },
      data: { isActive: account.active },
      overrideAccess: true,
    });
  }
  return Response.json(results);
}
