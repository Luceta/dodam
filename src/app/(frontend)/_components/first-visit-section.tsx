import { Building2, CircleHelp, ClipboardList } from "lucide-react";
import Link from "next/link";

import { HomeSection } from "./home-section";

// 처음 오시는 분께: 아이콘 카드 3장. 자주 묻는 질문은 메뉴·꼬리말에 없고 이 카드에서만 들어간다.
// 배치는 와이어프레임 HomeJFix: 세로 카드, 오른쪽 위 둥근 아이콘, 명조 제목. 화살표 문구는 쓰지 않는다.
// 와이어프레임의 섹션 설명·카드 설명 문구는 PRD 에 없고 "바우처 문의"는 확인 필요 35번이라 넣지 않았다.
const cards = [
  { href: "/intake", title: "초진 접수 방법", icon: ClipboardList },
  { href: "/facilities", title: "병원 둘러보기", icon: Building2 },
  { href: "/faq", title: "자주 묻는 질문", icon: CircleHelp },
] as const;

export function FirstVisitSection() {
  return (
    <HomeSection id="first-visit" title="처음 오시는 분께">
      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {cards.map(({ href, title, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 transition-colors hover:border-main-hover active:border-main-hover focus-visible:ring-2 focus-visible:ring-ring md:flex-col-reverse md:items-start md:p-6"
            >
              <span className="font-heading text-heading font-bold text-foreground">
                {title}
              </span>
              <span
                aria-hidden
                className="flex size-16 shrink-0 items-center justify-center rounded-full bg-secondary text-primary md:self-end"
              >
                {/* 아이콘 크기는 디자인 시스템(20·24px)을 따른다. 와이어프레임은 34px */}
                <Icon className="size-6" strokeWidth={1.5} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
