"use client";

// 예상하지 못한 오류 경계 (Client Component 필수). 같은 세그먼트의 layout 오류는 잡지 못한다.
// 문구는 오류 화면 Task 에서 확정한다.
export default function Error({ retry }: { error: Error; retry: () => void }) {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-10 md:px-6"
    >
      <h1 className="font-heading text-3xl font-bold text-foreground">
        문제가 생겼습니다
      </h1>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 underline underline-offset-4"
      >
        다시 시도
      </button>
    </main>
  );
}
