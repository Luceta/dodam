"use client";

import { Info } from "lucide-react";

import { Button } from "@/components/site/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/site/dialog";
import type { IntakeCopy } from "@/lib/content/types";
import { formatKstDateTime } from "@/lib/kst";

// 초진접수 마감 안내창(PRD 11-1, 13-2). 목록의 글쓰기 버튼과, 글을 쓰는 사이 마감되어 제출이 거절된 글쓰기 화면이 같이 쓴다.
// site/dialog(오버레이 없음, PC·모바일 같음). 열릴 때 포커스 이동, ESC·확인으로 닫기, 닫은 뒤 포커스 복귀(finalFocus)는 프리미티브가 맡는다.
// 빨강은 쓰지 않고 아이콘 + 글자로 알린다(PRD 13-2).
function IntakeClosedDialog({
  open,
  onOpenChange,
  copy,
  finalFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  copy: Pick<IntakeCopy, "nextOpenAt" | "closedNotice">;
  /** 닫은 뒤 포커스를 받을 요소. 없으면 연 순간 포커스가 있던 곳 */
  finalFocus?: () => HTMLElement | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={finalFocus}>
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
  );
}

export { IntakeClosedDialog };
