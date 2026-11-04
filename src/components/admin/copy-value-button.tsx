"use client"

import { Check, Copy } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/site/button"

// 원문 보기에서 값 하나를 복사하는 버튼(접수 담당자가 다른 프로그램에 옮겨 적을 때). 오시는 길 주소 복사와 같은 방식이다.
// 값은 화면에 이미 있는 것만 쓰고 기록·로그를 남기지 않는다. 결과는 버튼 글자와 aria-live 로 알린다.
function CopyValueButton({ label, value }: { label: string; value: string }) {
  const [result, setResult] = useState<"idle" | "copied" | "failed">("idle")

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setResult("copied")
    } catch {
      setResult("failed")
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        aria-label={`${label} 복사`}
        onClick={copy}
      >
        {result === "copied" ? (
          <Check className="size-4" aria-hidden />
        ) : (
          <Copy className="size-4" aria-hidden />
        )}
        복사
      </Button>
      <span aria-live="polite" className="text-label text-muted-foreground">
        {result === "copied" && "복사했습니다"}
        {result === "failed" &&
          "복사하지 못했습니다. 직접 선택해 복사해 주세요"}
      </span>
    </span>
  )
}

export { CopyValueButton }
