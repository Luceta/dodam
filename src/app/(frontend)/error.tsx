"use client";

import { Button } from "@/components/site/button";

// 예상하지 못한 오류 경계 (Client Component 필수). 같은 세그먼트의 layout 오류는 잡지 못한다.
// 모양은 404 화면(not-found-content.tsx)과 같은 제목 크기·여백을 쓰고, 다시 시도는 공통 버튼(누르는 대상 44px)이다.
// 공통 머리말·꼬리말·고정 바는 레이아웃이 그대로 그린다. 오류 내용(error.message)은 화면에 내보내지 않는다.
export default function Error({ retry }: { error: Error; retry: () => void }) {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-start gap-4 px-4 side-bar-gutter py-10 md:px-6 md:py-16"
    >
      <h1 className="font-heading text-display-2 break-keep text-foreground">
        문제가 생겼습니다
      </h1>
      <Button type="button" onClick={() => retry()}>
        다시 시도
      </Button>
    </main>
  );
}
