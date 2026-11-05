import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion"
import { Minus, Plus } from "lucide-react"
import type { ComponentProps } from "react"

import {
  Accordion,
  AccordionContent as UiAccordionContent,
  AccordionItem as UiAccordionItem,
} from "@/components/ui/accordion"
import { cn } from "@/lib/utils"

// 접힘/펼침(자주 묻는 질문). shadcn Accordion 을 쓰되(screen-flow 8장) 두 가지를 보정한다.
// - 트리거: PRD 11-1 은 +/− 표시라 shadcn 의 화살표 대신 Plus/Minus 를 쓴다. 와이어프레임 FaqG*: 질문 굵게(모바일 16 · 데스크톱 18px), 높이 58px 안팎, 답은 질문 글자 아래로 들여쓴다
// - 트리거는 aria-expanded 를 프리미티브가 맡는다. 열고 닫는 동작은 클라이언트에서 돈다
function AccordionItem({
  className,
  ...props
}: ComponentProps<typeof UiAccordionItem>) {
  return (
    <UiAccordionItem
      className={cn("border-b border-border", className)}
      {...props}
    />
  )
}

// headerRender: 트리거를 감싸는 제목 요소를 바꾼다(기본 h3). 페이지 제목 계층에 맞춰 <h2 /> 나, 구역 제목이 아니면 <div /> 를 넘긴다.
function AccordionTrigger({
  className,
  children,
  headerRender,
  ...props
}: AccordionPrimitive.Trigger.Props & {
  headerRender?: AccordionPrimitive.Header.Props["render"]
}) {
  return (
    <AccordionPrimitive.Header className="flex" render={headerRender}>
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "group/trigger flex min-h-11 flex-1 items-center justify-between gap-4 rounded-lg px-1 py-4 text-left text-body font-semibold text-foreground hover:text-main-hover active:text-main-hover focus-visible:ring-2 focus-visible:ring-ring md:text-body-lg",
          className,
        )}
        {...props}
      >
        {children}
        <Plus
          aria-hidden
          className="size-5 shrink-0 group-aria-expanded/trigger:hidden"
          strokeWidth={1.5}
        />
        <Minus
          aria-hidden
          className="hidden size-5 shrink-0 group-aria-expanded/trigger:block"
          strokeWidth={1.5}
        />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  )
}

function AccordionContent({
  className,
  ...props
}: ComponentProps<typeof UiAccordionContent>) {
  return (
    <UiAccordionContent
      className={cn(
        "pr-1 pb-4 pl-6 text-body text-muted-foreground",
        className,
      )}
      {...props}
    />
  )
}

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger }
