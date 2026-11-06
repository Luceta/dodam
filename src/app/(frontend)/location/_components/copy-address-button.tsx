"use client";

import { Copy } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/site/button";

// 주소 복사(PRD 11-1 오시는 길). 결과는 버튼 옆 글자로 알리고 스크린 리더도 읽게 aria-live 로 둔다.
// 복사할 수 없는 환경이면 실패 안내만 보인다. 주소는 위 <address> 에 글자로 있어 직접 선택해 복사할 수 있다.
// 안내 문구는 원문이 없어 자리 표시다(확인 필요 35번, 문구 마무리는 Task 017).
function CopyAddressButton({ address }: { address: string }) {
  const [result, setResult] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={copy}>
        <Copy className="size-4" aria-hidden />
        주소 복사
      </Button>
      <p
        aria-live="polite"
        className="basis-full text-label text-muted-foreground empty:hidden"
      >
        {result === "copied" && "[주소 복사 완료 안내 — 확인 필요 35번]"}
        {result === "failed" &&
          "[주소 복사 실패 안내(직접 선택해 복사) — 확인 필요 35번]"}
      </p>
    </>
  );
}

export { CopyAddressButton };
