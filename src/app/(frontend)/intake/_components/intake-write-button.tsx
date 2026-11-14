"use client";

import { Info } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { MouseEvent } from "react";

import { Button } from "@/components/site/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/site/dialog";
import { LinkButton } from "@/components/site/link-button";
import type { IntakeCopy } from "@/lib/content/types";
import { formatKstDateTime } from "@/lib/kst";
import { checkIntakeOpen } from "../actions";

// 글쓰기 버튼(PRD 11-1, 13-2). 열림 → 글쓰기 화면 링크, 마감 → 마감 안내창.
// 안내창은 site/dialog(오버레이 없음, PC·모바일 같음). 열릴 때 포커스 이동, ESC·확인으로 닫기,
// 닫은 뒤 글쓰기 버튼으로 포커스 복귀는 프리미티브가 맡는다(finalFocus).
// isOpen 은 화면을 그릴 때의 값이라, 누르는 순간 서버에 다시 묻고 그 결과로 이동하거나 안내창을 연다.
// 화면에 보인 상태와 다르면 마감 상자도 맞도록 화면을 다시 읽는다. 묻지 못하면 글쓰기 화면이 다시 판단한다.
// 빨강은 쓰지 않고 아이콘 + 글자로 알린다(PRD 13-2).
function IntakeWriteButton({
  isOpen,
  copy,
}: {
  isOpen: boolean;
  copy: Pick<IntakeCopy, "nextOpenAt" | "closedNotice">;
}) {
  const router = useRouter();
  const [closedOpen, setClosedOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  // 누르는 사이 화면을 다시 읽어 링크↔버튼이 바뀔 수 있어, 닫을 때 지금 있는 글쓰기로 포커스를 돌린다
  const triggerRef = useRef<HTMLAnchorElement | HTMLButtonElement | null>(null);
  // 여백 안에 두는 주 버튼. 누르는 영역 44px 이상(와이어프레임 52px)
  const className = "min-h-13 w-full md:w-auto md:min-w-36";

  function handleClick(event: MouseEvent) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      const nowOpen = await checkIntakeOpen().catch(() => true);
      if (nowOpen !== isOpen) router.refresh();
      if (nowOpen) router.push("/intake/new");
      else setClosedOpen(true);
    });
  }

  return (
    <>
      {isOpen ? (
        // JS 없이도 이동하도록 링크로 두고, 누를 때만 다시 확인한다
        <LinkButton
          ref={(element) => {
            triggerRef.current = element;
          }}
          href="/intake/new"
          className={className}
          aria-busy={pending || undefined}
          onClick={handleClick}
        >
          글쓰기
        </LinkButton>
      ) : (
        <Button
          ref={(element) => {
            triggerRef.current = element;
          }}
          className={className}
          aria-busy={pending || undefined}
          aria-haspopup="dialog"
          onClick={handleClick}
        >
          글쓰기
        </Button>
      )}
      <Dialog open={closedOpen} onOpenChange={setClosedOpen}>
        <DialogContent finalFocus={() => triggerRef.current}>
          <DialogTitle className="flex items-start gap-2">
            <Info
              aria-hidden
              className="mt-1.5 size-5 shrink-0"
              strokeWidth={1.5}
            />
            초진접수가 마감되었습니다
          </DialogTitle>
          {/* 다음 접수 일시가 없거나 지났으면 그 줄을 빼고 안내문을 창 설명으로 읽게 한다(next-open.ts) */}
          {copy.nextOpenAt ? (
            <>
              <DialogDescription>
                다음 초진 접수는 <b>{formatKstDateTime(copy.nextOpenAt)}</b>
                부터입니다.
              </DialogDescription>
              <p className="mt-2 text-label text-muted-foreground">
                {copy.closedNotice}
              </p>
            </>
          ) : (
            <DialogDescription>{copy.closedNotice}</DialogDescription>
          )}
          <div className="mt-6 flex justify-end">
            <DialogClose render={<Button />}>확인</DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export { IntakeWriteButton };
