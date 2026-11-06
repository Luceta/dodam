import { notFound } from "next/navigation";

import type { Payload } from "payload";

import {
  createCounterStore,
  createIntakePasswordStore,
  getIntakePayload,
  hasViewToken,
  issueViewToken,
} from "@/lib/intake/access";
import {
  checkIntakePassword,
  postRateLimitKey,
} from "@/lib/intake/password-check";
import {
  createIntakeRequest,
  updateIntakeRequest,
} from "@/lib/intake/requests";
import {
  LOCK_MINUTES,
  MAX_FAILURES,
  POST_MAX_FAILURES,
} from "@/lib/intake/policy";
import { allowSubmit } from "@/lib/intake/submit-limit";
import type { PublicId } from "@/lib/intake/types";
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
// 리뷰 보완: ?step=parallel(동시 틀린 시도 10건), ?step=post-limit(IP 를 바꾼 대입),
// ?step=submit-limit(같은 IP 제출 4건), ?step=conflict(같은 글 동시 수정 2건).

/** 비밀번호 "1234" 의 가짜 글 하나를 만든다 */
async function createTestPost(payload: Payload, title: string) {
  const publicId = createPublicId();
  const now = new Date();
  const doc = await payload.create({
    collection: "intake-requests",
    overrideAccess: true,
    data: {
      publicId,
      title,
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
  return { publicId: publicId as PublicId, id: doc.id };
}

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
      isSecret: true,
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
  if (step === "parallel" || step === "post-limit") {
    const payload = await getIntakePayload();
    const store = createIntakePasswordStore(payload);
    const { publicId } = await createTestPost(
      payload,
      "[테스트] 동시 대입 점검",
    );
    const now = new Date();
    const results = await Promise.all(
      Array.from(
        { length: step === "parallel" ? 10 : POST_MAX_FAILURES + 2 },
        (_, i) =>
          checkIntakePassword(store, {
            publicId,
            password: "0000",
            // parallel 은 같은 IP, post-limit 은 시도마다 다른 IP
            ip: step === "parallel" ? "198.51.100.40" : `198.51.100.${i + 1}`,
            now,
          }),
      ),
    );
    const correctAfter = await checkIntakePassword(store, {
      publicId,
      password: "1234",
      ip: "198.51.100.250",
      now,
    });
    const { docs } = await payload.find({
      collection: "intake-rate-limits",
      where: { key: { equals: postRateLimitKey(publicId) } },
      overrideAccess: true,
      depth: 0,
    });
    return Response.json({
      invalid: results.filter((r) => !r.ok && r.reason === "invalid").length,
      locked: results.filter((r) => !r.ok && r.reason === "locked").length,
      postFailCount: docs[0]?.failCount,
      correctAfter,
    });
  }
  if (step === "submit-limit") {
    const payload = await getIntakePayload();
    const store = createCounterStore(payload);
    const ip = `203.0.113.${Math.floor(Math.random() * 200) + 1}`;
    const now = new Date();
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await allowSubmit(store, ip, now));
    return Response.json({ results });
  }
  if (step === "conflict") {
    const payload = await getIntakePayload();
    const { publicId, id } = await createTestPost(
      payload,
      "[테스트] 동시 수정 점검",
    );
    const input = (title: string) => ({
      title,
      isSecret: true,
      name: "테스트",
      residentIdFront7: "000101-3",
      phone: "010-0000-0000",
      consentAgreed: true as const,
      consentVersion: 1,
      submissionKey: "",
    });
    // 두 탭이 같은 화면(editCount 0)에서 동시에 저장한다
    const results = await Promise.all([
      updateIntakeRequest(
        publicId,
        input("[테스트] 동시 수정 A"),
        new Date(),
        0,
      ),
      updateIntakeRequest(
        publicId,
        input("[테스트] 동시 수정 B"),
        new Date(),
        0,
      ),
    ]);
    const doc = await payload.findByID({
      collection: "intake-requests",
      id,
      overrideAccess: true,
      depth: 0,
    });
    const revisions = await payload.count({
      collection: "intake-request-revisions",
      where: { request: { equals: id } },
      overrideAccess: true,
    });
    return Response.json({
      results,
      editCount: doc.editCount,
      title: doc.title,
      revisions: revisions.totalDocs,
    });
  }
  if (step === "token") {
    const id = url.searchParams.get("id") ?? "";
    return Response.json({ valid: await hasViewToken(id as never) });
  }

  const payload = await getIntakePayload();
  const store = createIntakePasswordStore(payload);
  const { publicId } = await createTestPost(
    payload,
    "[테스트] 비밀번호 확인 점검",
  );
  const now = new Date();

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
