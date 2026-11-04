import { notFound } from "next/navigation";

import {
  createIntakePasswordStore,
  getIntakePayload,
  hasViewToken,
  issueViewToken,
} from "@/lib/intake/access";
import { checkIntakePassword } from "@/lib/intake/password-check";
import { createIntakeRequest } from "@/lib/intake/requests";
import { LOCK_MINUTES, MAX_FAILURES } from "@/lib/intake/policy";
import {
  createPublicId,
  encryptField,
  hashPassword,
  hashPhone,
} from "@/lib/intake/protect";

// 글 비밀번호 확인·시도 제한·열람 토큰을 실제 로컬 DB 로 점검하는 개발 전용 주소(Task 012-3).
// production 은 404 다. 가짜 데이터만 쓰고, 만든 글은 지우지 않는다(삭제 경로 없음, 제목 "[테스트]").
// ?step=check: 비밀번호 확인·잠금·해제 시나리오(시각은 주입), ?step=issue: 열람 토큰 쿠키 발급,
// ?step=token&id=…: 쿠키가 그 글에 유효한지, ?step=submit-twice: 멱등 키·중복 의심(Task 014-1),
// ?step=set-open&value=false|true: 로컬 마감 스위치 바꾸기(Task 014 점검용).
export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production") notFound();
  const url = new URL(request.url);
  const step = url.searchParams.get("step");

  if (step === "issue") {
    const id = createPublicId();
    await issueViewToken(id);
    return Response.json({ issuedFor: id, other: createPublicId() });
  }
  if (step === "submit-twice") {
    // 같은 멱등 키로 두 번 저장 → 한 건만. 같은 전화번호 → 중복 의심
    const key = createPublicId();
    const input = {
      title: "[테스트] 중복 제출 점검",
      password: "1234",
      name: "중복테스트",
      residentIdFront7: "000101-3",
      phone: "010-1111-2222",
      consentAgreed: true as const,
      consentVersion: 1,
      submissionKey: key,
    };
    const first = await createIntakeRequest(input, new Date());
    const second = await createIntakeRequest(input, new Date());
    const payload = await getIntakePayload();
    const { docs } = await payload.find({
      collection: "intake-requests",
      where: { submissionKey: { equals: key } },
      overrideAccess: true,
      depth: 0,
      select: { isDuplicateSuspect: true },
    });
    return Response.json({
      first,
      second,
      saved: docs.length,
      duplicateSuspect: docs[0]?.isDuplicateSuspect,
    });
  }
  if (step === "set-open") {
    // 로컬 DB 의 마감 스위치를 바꾼다(점검 뒤 되돌린다)
    const payload = await getIntakePayload();
    const isOpen = url.searchParams.get("value") !== "false";
    await payload.updateGlobal({
      slug: "intake-settings",
      data: { isOpen },
      overrideAccess: true,
    });
    return Response.json({ isOpen });
  }
  if (step === "token") {
    const id = url.searchParams.get("id") ?? "";
    return Response.json({ valid: await hasViewToken(id as never) });
  }

  const payload = await getIntakePayload();
  const store = createIntakePasswordStore(payload);
  const publicId = createPublicId();
  const now = new Date();
  await payload.create({
    collection: "intake-requests",
    overrideAccess: true,
    data: {
      publicId,
      title: "[테스트] 비밀번호 확인 점검",
      isSecret: true,
      passwordHash: await hashPassword("1234"),
      receivedAt: now.toISOString(),
      name: encryptField("테스트"),
      residentIdFront7: encryptField("000101-3"),
      phone: encryptField("010-0000-0000"),
      phoneHash: hashPhone("010-0000-0000"),
      consentAgreed: true,
      consentAt: now.toISOString(),
      consentVersion: 1,
      status: "waiting",
      isDuplicateSuspect: false,
      submissionKey: createPublicId(),
      editCount: 0,
    },
  });

  const ip = "198.51.100.23";
  const at = (minutes: number) => new Date(now.getTime() + minutes * 60_000);
  const check = (password: string, minutes: number, id: string = publicId) =>
    checkIntakePassword(store, {
      publicId: id,
      password,
      ip,
      now: at(minutes),
    });

  const results: Record<string, unknown> = {
    correct: await check("1234", 0),
    wrong: await check("9999", 0),
    missing: await check("1234", 0, createPublicId()),
    malformed: await check("1234", 0, "bad"),
  };
  const failures = [];
  for (let i = 1; i <= MAX_FAILURES; i++) failures.push(await check("0000", i));
  results.failures = failures;
  results.lockedWithCorrect = await check("1234", MAX_FAILURES + 1);
  results.afterLock = await check("1234", MAX_FAILURES + LOCK_MINUTES + 1);

  const { docs } = await payload.find({
    collection: "intake-rate-limits",
    where: { key: { like: `${publicId}.` } },
    overrideAccess: true,
    depth: 0,
  });
  results.rateLimitRow = docs.map((row) => ({
    failCount: row.failCount,
    lockedUntil: row.lockedUntil ?? null,
    keyHasIp: String(row.key).includes(ip),
  }));
  return Response.json(results);
}
