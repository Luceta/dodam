"use client";

import { useTransition } from "react";

import { Button } from "@/components/site/button";
import { ButtonSpinner } from "@/components/site/loading-spinner";

/** "불러오는 중…"을 보이는 최소 시간. 바로 실패하면 표시가 번쩍하고 끝나 버튼이 안 눌린 것처럼 보인다 */
const MIN_PENDING_MS = 500;

// 예상하지 못한 오류 경계 (Client Component 필수). 같은 세그먼트의 layout 오류는 app/global-error.tsx 가 받는다(문구를 바꾸면 같이 고친다).
// 모양은 404 화면(not-found-content.tsx)과 같은 제목 크기·여백을 쓰고, 다시 시도는 공통 버튼(누르는 대상 44px)이다.
// 공통 머리말·꼬리말·고정 바는 레이아웃이 그대로 그린다. 오류 내용(error.message)은 화면에 내보내지 않는다.
// 전화 안내·홈 버튼은 두지 않는다(사용자 결정 2026-12-28). 전화번호는 꼬리말에 있다.
export default function Error({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const [pending, startTransition] = useTransition();

  // retry 는 화면을 다시 받아 그리는 동안 끝나지 않는 transition 이라, 그 시간도 pending 에 들어간다
  function handleRetry() {
    startTransition(async () => {
      await new Promise((resolve) => setTimeout(resolve, MIN_PENDING_MS));
      startTransition(() => retry());
    });
  }

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-start gap-4 px-4 side-bar-gutter py-10 md:px-6 md:py-16"
    >
      <h1 className="font-heading text-display-2 break-keep text-foreground">
        문제가 생겼습니다
      </h1>
      <p className="text-body break-keep text-muted-foreground">
        잠시 후 다시 시도해 주세요.
      </p>
      <Button
        type="button"
        disabled={pending}
        aria-busy={pending || undefined}
        onClick={handleRetry}
      >
        {pending ? <ButtonSpinner /> : null}
        {pending ? "불러오는 중…" : "다시 시도"}
      </Button>
    </main>
  );
}
