"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Info } from "lucide-react";

import { Button } from "@/components/site/button";
import { Dialog, DialogClose, DialogContent } from "@/components/site/dialog";

// 진료실 마감 안내창(사용자 결정 2026-12-22, A안: 관리자가 쓴 문구만 보이고 자동 제목은 없다).
// 글쓰기 폼의 희망 의사 선택에서 마감된 진료실을 누르면 뜬다. 틀은 초진접수 마감 안내창(intake-closed-dialog.tsx)과 같다:
// site/dialog(오버레이 없음), 열릴 때 포커스 이동, ESC·확인으로 닫기, 닫은 뒤 포커스 복귀는 프리미티브가 맡는다.
// 제목 줄이 따로 없어 문구 자체를 창 이름(Title)으로 읽힌다. 제목 글자(24px)가 아니라 본문 글자로 그리려고
// site/dialog 의 DialogTitle 대신 프리미티브를 <p> 로 그린다. 관리자 문구의 줄바꿈은 그대로, 한국어는 낱말 단위로 줄을 바꾼다.
function RoomClosedDialog({
  open,
  notice,
  onOpenChange,
  finalFocus,
}: {
  open: boolean;
  /** 보일 문구(room-closing.ts roomClosedNotice). 닫히는 동안에도 글자가 비지 않게 열림과 따로 받는다 */
  notice: string;
  onOpenChange: (open: boolean) => void;
  /** 닫은 뒤 포커스를 받을 요소. 없으면 연 순간 포커스가 있던 곳 */
  finalFocus?: () => HTMLElement | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={finalFocus}>
        <div className="flex items-start gap-2">
          <Info
            aria-hidden
            className="mt-1 size-5 shrink-0 text-foreground"
            strokeWidth={1.5}
          />
          <DialogPrimitive.Title
            render={<p />}
            className="text-body break-keep whitespace-pre-line text-foreground"
          >
            {notice}
          </DialogPrimitive.Title>
        </div>
        <div className="mt-6 flex justify-end">
          <DialogClose render={<Button />}>확인</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { RoomClosedDialog };
