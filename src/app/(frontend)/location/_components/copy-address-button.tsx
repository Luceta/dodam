"use client";

import { CircleCheck, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/site/button";

// 주소 복사(PRD 11-1 오시는 길). 성공하면 버튼 줄 바로 아래에 2초 떴다 사라지는 알림으로 알린다(2026-11-11 사용자 결정).
// 알림은 문서 흐름 밖(absolute)이라 옆의 전화하기 버튼이 밀리지 않는다. 예전에는 버튼 사이에 안내 문단이 끼어 전화하기가 다음 줄로 밀렸다.
// 부모(page.tsx 의 버튼 줄 div)가 relative 라 알림이 그 줄 아래 16px 에 붙는다. 버튼 자체는 누른 뒤에도 바뀌지 않는다.
// 복사할 수 없는 환경이면 아무 알림도 띄우지 않는다(실패 안내 없음, 사용자 결정). 주소는 위 <address> 에 글자로 있어 직접 복사할 수 있다.
// 알림은 role=status 라 뜨는 순간 한 번 읽힌다. 다시 누르면 알림을 새로 쌓지 않고 2초를 다시 센다. 알림을 누르면 바로 닫힌다.

const TOAST_MS = 2000;

function CopyAddressButton({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function show() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCopied(true);
    timerRef.current = setTimeout(() => setCopied(false), TOAST_MS);
  }

  function dismiss() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCopied(false);
  }

  // 페이지를 떠날 때 남은 타이머를 정리한다
  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      show();
    } catch {
      // 복사 불가 환경: 알림 없이 둔다
    }
  }

  return (
    <>
      {/* 호버·press 는 이 버튼만 초록(primary). outline 기본은 러스트지만 복사 알림의 초록 체크와 이어지게 한 예외(2026-11-12 사용자 결정 D10) */}
      <Button
        type="button"
        variant="outline"
        onClick={copy}
        className="hover:border-primary hover:text-primary active:border-primary active:text-primary"
      >
        <Copy className="size-4" aria-hidden />
        주소 복사
      </Button>
      <div
        role="status"
        className="absolute top-[calc(100%+1rem)] left-0 z-10 max-w-full"
      >
        {copied ? (
          <button
            type="button"
            onClick={dismiss}
            aria-label="알림 닫기"
            className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-card px-3 py-2 text-label text-foreground shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-150"
          >
            {/* 체크는 브랜드 초록(primary): 성공 신호. 버튼 호버도 같은 초록이라 색이 이어진다(2026-11-12 사용자 결정 D10) */}
            <CircleCheck className="size-4 shrink-0 text-primary" aria-hidden />
            주소가 복사되었습니다
          </button>
        ) : null}
      </div>
    </>
  );
}

export { CopyAddressButton };
