"use client";

import { Info } from "lucide-react";
import { useEffect, useRef } from "react";

import {
  AnchoredPopover,
  AnchoredPopoverClose,
  AnchoredPopoverTitle,
} from "@/components/site/anchored-popover";
import { Button } from "@/components/site/button";

type RoomClosedCloseReason = "dismiss" | "outside";

// 진료실 마감 안내 팝업(사용자 결정 2026-12-22, A안: 관리자가 쓴 문구만 보이고 자동 제목은 없다).
// 글쓰기 폼의 희망 의사 선택에서 마감된 진료실을 누르면 그 선택지 바로 아래에 붙어서 뜬다(화면 가운데 창이 아니다, 2026-12-22 사용자 요청).
// 모양은 site/anchored-popover(주소 복사 알림·어드민 팝업과 같은 결): 본문보다 한 단계 작은 글자, 작은 확인 버튼 하나.
// 열리면 확인 버튼으로 포커스가 가고, 확인·ESC 로 닫으면 부르는 쪽이 그 선택지로 포커스를 돌린다.
// 바깥을 눌러 닫혔으면 누른 곳에 둔다(admin-popup 과 같은 규칙). 다른 마감 선택지를 누른 것은 닫지 않고 그쪽으로 옮긴다.
// 제목 줄이 따로 없어 문구 자체를 창 이름(aria-labelledby)으로 읽힌다. 관리자 문구의 줄바꿈은 그대로, 한국어는 낱말 단위로 줄을 바꾼다.
function RoomClosedPopover({
  open,
  notice,
  anchor,
  boundary,
  onClose,
}: {
  open: boolean;
  /** 보일 문구(room-closing.ts roomClosedNotice) */
  notice: string;
  /** 누른 선택지(label). 팝업이 이 아래에 붙는다 */
  anchor: Element | null;
  /** 팝업이 넘지 않을 영역(희망 의사 묶음 fieldset) */
  boundary: Element | null;
  onClose: (reason: RoomClosedCloseReason) => void;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  // 처음 열 때는 프리미티브(initialFocus)가 확인 버튼으로 포커스를 옮긴다. 열린 채 다른 마감 선택지로 옮겨 가면
  // 열림이 바뀌지 않아 그 처리가 다시 돌지 않으므로 직접 옮긴다(누르는 순간 포커스가 그 라디오로 가 있다)
  useEffect(() => {
    if (!open || !anchor) return;
    const frame = requestAnimationFrame(() => confirmRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open, anchor]);

  return (
    <AnchoredPopover
      open={open}
      anchor={anchor}
      collisionBoundary={boundary}
      initialFocus={confirmRef}
      // 닫은 뒤 포커스는 부르는 쪽(doctor-choice.tsx)이 옮긴다. 프리미티브가 연 순간의 요소로 돌리지 않게 끈다
      finalFocus={false}
      onOpenChange={(nextOpen, details) => {
        if (nextOpen) return;
        if (details.reason === "outside-press") {
          // 다른 마감 선택지를 누른 것이면 그 선택지의 클릭 처리가 팝업을 옮긴다(여기서 닫으면 깜빡인다)
          const target = details.event.target;
          if (
            target instanceof Element &&
            target.closest("[data-room-closed]")
          ) {
            return;
          }
          onClose("outside");
          return;
        }
        // 탭으로 팝업 밖으로 나간 것이면 포커스는 이미 다음 요소에 있다
        onClose(details.reason === "focus-out" ? "outside" : "dismiss");
      }}
    >
      <div className="flex items-start gap-2">
        <Info
          aria-hidden
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          strokeWidth={1.5}
        />
        <AnchoredPopoverTitle
          render={<p />}
          className="text-label break-keep whitespace-pre-line text-foreground"
        >
          {notice}
        </AnchoredPopoverTitle>
      </div>
      <div className="mt-2 flex justify-end">
        <AnchoredPopoverClose ref={confirmRef} render={<Button />}>
          확인
        </AnchoredPopoverClose>
      </div>
    </AnchoredPopover>
  );
}

export { RoomClosedPopover };
export type { RoomClosedCloseReason };
