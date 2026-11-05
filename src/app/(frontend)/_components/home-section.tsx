import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// 홈 섹션 공통 틀. 제목(h2)과 aria-labelledby 를 묶고 본문 폭을 맞춘다.
// 와이어프레임 HomeJFix 는 섹션 바탕을 번갈아 칠하지 않고 모두 페이지 바탕이다(면 분리는 카드 선이 맡는다).
// 세로 여백은 간격 스케일 40·64px. aside 는 제목 줄 오른쪽(모바일은 아래)에 붙는 링크·버튼 자리다.
// description 은 제목 아래 한 줄 설명이다.
export function HomeSection({
  id,
  title,
  description,
  aside,
  className,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`}>
      <div
        className={cn(
          "mx-auto w-full max-w-5xl px-4 side-bar-gutter py-10 md:px-6 md:py-16",
          className,
        )}
      >
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between md:gap-6">
          <div className="flex flex-col gap-1">
            <h2
              id={`${id}-title`}
              className="font-heading text-heading font-bold text-foreground md:text-display-2"
            >
              {title}
            </h2>
            {description ? (
              <p className="text-body text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}
