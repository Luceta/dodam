import { Building2, CircleHelp, ClipboardList } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { cn } from "@/lib/utils";

// 홈 "처음 오시는 분께" 카드 배치 비교(개발 서버 전용, production 은 404). /dev/side-bar-compare 와 같은 방식이다.
// A: 지금 홈(아이콘 오른쪽 위 · 제목 왼쪽 아래), B: 48px 원 + 제목 가운데 한 줄(추천), C: 원 없이 제목 크기 아이콘 + 제목 가운데 한 줄.
const isProduction = process.env.NODE_ENV === "production";

export const metadata: Metadata = isProduction
  ? {}
  : { title: "처음 오시는 분께 카드 비교", robots: { index: false } };

const cards = [
  { href: "/intake", title: "초진 접수 방법", icon: ClipboardList },
  { href: "/facilities", title: "병원 둘러보기", icon: Building2 },
  { href: "/faq", title: "자주 묻는 질문", icon: CircleHelp },
] as const;

const cardBase =
  "flex h-full rounded-lg border border-border bg-card transition-colors hover:border-main-hover active:border-main-hover focus-visible:ring-2 focus-visible:ring-ring";
const titleClass = "font-heading text-heading font-bold text-foreground";

const variants = [
  {
    key: "a",
    title: "A. 지금 (아이콘 오른쪽 위 · 제목 왼쪽 아래)",
    note: "와이어프레임 HomeJFix 배치. 원 64·84px",
  },
  {
    key: "b",
    title: "B. 48px 원 + 제목, 가운데 한 줄 (추천)",
    note: "원 48px · 아이콘 24px · 제목 24px",
  },
  {
    key: "c",
    title: "C. 원 없이 제목 크기 아이콘 + 제목, 가운데 한 줄",
    note: "아이콘 24px(제목과 같은 크기) · 제목 24px",
  },
] as const;

function Cards({ variant }: { variant: "a" | "b" | "c" }) {
  return (
    <ul className="mt-4 grid gap-4 md:grid-cols-3">
      {cards.map(({ href, title, icon: Icon }) => (
        <li key={href}>
          {variant === "a" ? (
            <Link
              href={href}
              className={cn(cardBase, "flex-col gap-3 p-5 md:p-7")}
            >
              <span
                aria-hidden
                className="flex size-16 shrink-0 items-center justify-center self-end rounded-full bg-secondary text-primary md:size-21"
              >
                <Icon className="size-6" strokeWidth={1.5} />
              </span>
              <span className={titleClass}>{title}</span>
            </Link>
          ) : (
            <Link
              href={href}
              className={cn(
                cardBase,
                "min-h-22 items-center justify-center gap-4 p-4 md:p-6",
              )}
            >
              {variant === "b" ? (
                <span
                  aria-hidden
                  className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"
                >
                  <Icon className="size-6" strokeWidth={1.5} />
                </span>
              ) : (
                <Icon
                  aria-hidden
                  className="size-6 shrink-0 text-primary"
                  strokeWidth={1.5}
                />
              )}
              <span className={titleClass}>{title}</span>
            </Link>
          )}
        </li>
      ))}
    </ul>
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
        처음 오시는 분께 카드 비교
      </h1>
      <p className="mt-2 text-body text-muted-foreground">
        세 안을 같은 폭에서 위아래로 비교합니다. 화면 폭을 줄이면 모바일(한 열)
        모습도 볼 수 있습니다.
      </p>
      {variants.map(({ key, title, note }) => (
        <section key={key} aria-label={title} className="mt-10">
          <h2 className="text-body font-bold text-foreground">{title}</h2>
          <p className="mt-1 text-caption text-muted-foreground">{note}</p>
          <Cards variant={key} />
        </section>
      ))}
    </main>
  );
}
