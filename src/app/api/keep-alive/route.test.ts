import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getIntakeIsOpen } from "@/lib/intake/settings";
import { GET } from "./route";

vi.mock("@/lib/intake/settings", () => ({ getIntakeIsOpen: vi.fn() }));

const readDb = vi.mocked(getIntakeIsOpen);
const call = (authorization?: string) =>
  GET(
    new NextRequest("http://localhost/api/keep-alive", {
      headers: authorization ? { authorization } : {},
    }),
  );

beforeEach(() => {
  readDb.mockReset().mockResolvedValue(false);
  vi.stubEnv("CRON_SECRET", "test-secret");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/keep-alive", () => {
  it("비밀값이 맞으면 DB 를 한 번 읽고 200 이다", async () => {
    const response = await call("Bearer test-secret");
    expect(response.status).toBe(200);
    expect(readDb).toHaveBeenCalledTimes(1);
  });

  it.each([undefined, "Bearer wrong", "test-secret"])(
    "비밀값이 없거나 다르면(%s) DB 를 읽지 않고 401 이다",
    async (authorization) => {
      expect((await call(authorization)).status).toBe(401);
      expect(readDb).not.toHaveBeenCalled();
    },
  );

  it("CRON_SECRET 을 등록하지 않았으면 무엇을 보내도 401 이다", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
    expect((await call("Bearer undefined")).status).toBe(401);
    expect(readDb).not.toHaveBeenCalled();
  });

  it("DB 를 못 읽으면 로그를 남기고 500 이다", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    readDb.mockRejectedValue(new Error("연결 실패"));
    expect((await call("Bearer test-secret")).status).toBe(500);
    expect(log).toHaveBeenCalledWith("DB 자동 조회 실패: Error: 연결 실패");
  });
});
