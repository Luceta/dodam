"use client"

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"

import { floatingCardClass } from "@/components/site/floating-card"
import {
  Dialog,
  DialogClose,
  DialogPortal,
  DialogTrigger,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

// 떠 있는 카드형 안내창(마감 안내창·진료 일정 팝업). shadcn Dialog 를 쓰되(screen-flow 8장)
// shadcn DialogContent 는 배경을 어둡게·흐리게 하는 오버레이를 항상 그려서 PRD 6-5 와 어긋난다.
// 그래서 오버레이 없이 Popup 만 그린다. 모달(기본값)이라 뒤 화면 조작은 막히고,
// 포커스 가두기·ESC 닫기·닫은 뒤 트리거로 포커스 복귀는 프리미티브가 맡는다.
function DialogContent({ className, ...props }: DialogPrimitive.Popup.Props) {
  return (
    <DialogPortal>
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={cn(
          floatingCardClass,
          "fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 outline-none",
          className,
        )}
        {...props}
      />
    </DialogPortal>
  )
}

// 제목·설명은 shadcn 원본의 작은 글자(text-base·text-sm, leading-none)가 병합되지 않고 남아
// 프리미티브를 직접 쓴다(src/lib/utils.ts 주석)
function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("font-heading text-heading text-foreground", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("mt-3 text-body text-foreground", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
}
