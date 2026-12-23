"use client"

import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

// 누른 요소 바로 아래에 붙어서 뜨는 작은 팝업(사용자 결정 2026-12-22: "팝업은 떠서 뜨는 창, 확인 창은 작게").
// 오시는 길 "주소가 복사되었습니다" 알림(location/_components/copy-address-button.tsx)·어드민 팝업(admin/admin-popup.tsx)과
// 같은 결이다: 문서 흐름 밖에 테두리 + 그림자 카드로 뜨고 아래 본문을 밀지 않는다. 배경을 어둡게·흐리게 하지 않는다(PRD 6-5).
// 화면 가운데 안내창(site/dialog.tsx)과 달리 모달이 아니라 뒤 화면을 막지 않고 포커스도 가두지 않는다.
// 위치·화면 밖으로 나가지 않게 밀기는 Base UI Popover 의 Positioner 가 맡는다. 바깥 누름·ESC·포커스가 빠져나가면
// onOpenChange(false, 이유)가 오므로, 닫을지와 포커스를 어디로 돌릴지는 부르는 쪽이 정한다(트리거 없이 열고 닫는 제어형).
// 제목(AnchoredPopoverTitle)을 넣으면 role="dialog" 창의 이름(aria-labelledby)으로 자동 연결된다.
function AnchoredPopover({
  open,
  onOpenChange,
  anchor,
  collisionBoundary,
  initialFocus,
  finalFocus,
  className,
  children,
}: {
  open: boolean
  onOpenChange: PopoverPrimitive.Root.Props["onOpenChange"]
  /** 팝업이 붙을 요소. 아래쪽 시작선에 맞춰 뜬다 */
  anchor: Element | null
  /** 이 요소 밖으로 나가지 않게 좌우로 민다(없으면 화면). 폭도 이 요소 폭을 넘지 않는다 */
  collisionBoundary?: Element | null
  initialFocus?: PopoverPrimitive.Popup.Props["initialFocus"]
  finalFocus?: PopoverPrimitive.Popup.Props["finalFocus"]
  className?: string
  children: ReactNode
}) {
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner
          anchor={anchor}
          side="bottom"
          align="start"
          sideOffset={4}
          // 경계를 주면 그 안에서만 좌우로 밀고, 위로 뒤집지 않는다(아래 본문 쪽으로 뜨는 자리를 지킨다)
          collisionBoundary={collisionBoundary ?? "clipping-ancestors"}
          collisionPadding={collisionBoundary ? 0 : 16}
          collisionAvoidance={
            collisionBoundary ? { side: "none", align: "shift" } : undefined
          }
          className="z-50"
        >
          {/* 폭: 내용만큼, 최대 20rem. 경계(--available-width)보다 넓어지지 않아 360px 에서도 가로로 넘치지 않는다 */}
          <PopoverPrimitive.Popup
            initialFocus={initialFocus}
            finalFocus={finalFocus}
            className={cn(
              "w-max max-w-[min(20rem,var(--available-width))] rounded-lg border border-border bg-card p-3 text-card-foreground shadow-md outline-none",
              "motion-safe:transition-opacity motion-safe:duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0",
              className,
            )}
          >
            {children}
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

const AnchoredPopoverTitle = PopoverPrimitive.Title
const AnchoredPopoverClose = PopoverPrimitive.Close

export { AnchoredPopover, AnchoredPopoverClose, AnchoredPopoverTitle }
