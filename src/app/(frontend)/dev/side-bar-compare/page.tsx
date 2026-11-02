import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SideBar } from "@/components/site/floating-bars";

// 오른쪽 고정 바 비교 화면(개발 서버 전용, production 은 404). /dev/screen-states 와 같은 방식이다.
// 위 줄: 선택안 B(짧은 라벨 한 줄)와 이전 A안. 아래 줄: 다른 모양(아이콘만, 참고 사이트 단색).
// 모두 고정 위치를 풀어 나란히 놓는다. 원 안에 글자가 들어가는 모양은 1280px 이상에서만 보인다.
const isProduction = process.env.NODE_ENV === "production";

// production 에서는 404 응답에 이 페이지 제목이 남지 않게 메타데이터도 비운다(/dev/screen-states 와 같다).
export const metadata: Metadata = isProduction
  ? {}
  : { title: "오른쪽 고정 바 비교", robots: { index: false } };

// 간격 통일 비교(2026-11-03): 3안은 지금 사이트(원, 카톡 라벨이 병원·연구소 한 줄이라 모든 칸 간격 8px), 1안은 둥근 사각형 hover.
// 위 줄은 마우스를 올려 보는 실제 바, 아래 줄은 카톡 병원 칸을 hover 상태로 고정한 모습이다.
const spacingVariants = [
  {
    title: "3안. 지금 그대로 (원)",
    note: "라벨이 한 줄(병원·연구소)이라 모든 칸 아이콘 18px · 간격 8px",
    variant: "compact",
  },
  {
    title: "1안. 둥근 사각형 hover",
    note: "여섯 칸 모두 아이콘 18px · 간격 8px · 글자 10px · 줄 높이 1.2",
    variant: "square",
  },
] as const;

const labelVariants = [
  {
    title: "B. 짧은 라벨 한 줄 (선택안)",
    note: "의원 · 연구소 · 글자 10px · 아이콘 18px · 간격 8px · 위치·전화는 채운 대표색",
    variant: "compact",
  },
  {
    title: "참고: 이전 간격 4px의 A안",
    note: "도담정신 / 건강의학과 · 글자 8.5px · 간격 2px",
    variant: "label",
  },
] as const;

const otherVariants = [
  { title: "아이콘만", note: "모든 폭에서 라벨 없음", variant: "icon" },
  {
    title: "참고 사이트 방식(단색)",
    note: "채운 아이콘을 모두 대표색으로",
    variant: "mono",
  },
] as const;

function Group({
  heading,
  items,
  hoverKey,
}: {
  heading: string;
  items: readonly {
    title: string;
    note: string;
    variant: "label" | "compact" | "icon" | "mono" | "square";
  }[];
  hoverKey?: string;
}) {
  return (
    <section aria-label={heading} className="mt-8">
      <h2 className="text-body font-bold text-foreground">{heading}</h2>
      <ul className="mt-4 flex flex-wrap gap-12">
        {items.map(({ title, note, variant }) => (
          <li key={title} className="flex flex-col items-center gap-2">
            <h3 className="text-label font-bold text-foreground">{title}</h3>
            <p className="max-w-48 text-center text-caption text-muted-foreground">
              {note}
            </p>
            <SideBar variant={variant} preview hoverKey={hoverKey} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Page() {
  if (isProduction) notFound();

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-6 md:py-10"
    >
      <h1 className="font-heading text-display-2 font-bold text-foreground">
        오른쪽 고정 바 비교
      </h1>
      <p className="mt-2 text-body text-muted-foreground">
        화면 폭을 1280px 이상으로 두면 원 안에 글자가 보입니다. 마우스를 올리면
        원이 대표색으로 칠해집니다.
      </p>
      <Group heading="간격 통일 비교 (평상시)" items={spacingVariants} />
      <Group
        heading="간격 통일 비교 (카톡 의원 hover 고정)"
        items={spacingVariants}
        hoverKey="kakao-clinic"
      />
      <Group heading="원 안 글자" items={labelVariants} />
      <Group heading="다른 모양" items={otherVariants} />
    </main>
  );
}
