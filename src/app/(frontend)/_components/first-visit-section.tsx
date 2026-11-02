import { Building2, CircleHelp, ClipboardList } from "lucide-react";
import Link from "next/link";

import { HomeSection } from "./home-section";

// 처음 오시는 분께: 아이콘 카드 3장. 자주 묻는 질문은 메뉴·꼬리말에 없고 이 카드에서만 들어간다.
// 배치는 와이어프레임 HomeJFix: 세로 카드, 오른쪽 위 84px 둥근 아이콘, 명조 제목.
// 설명은 초진 접수·병원 둘러보기만 둔다(2026-11-03 사용자 결정, 3107 문구 참조). 섹션 설명은 두지 않는다.
// 설명 문구는 와이어프레임 원문이라 병원 확인이 필요하다(확인 필요 35번).
const cards: readonly {
  href: string;
  title: string;
  description?: string;
  icon: typeof ClipboardList;
}[] = [
  {
    href: "/intake",
    title: "초진 접수 방법",
    description: "2개월마다 게시판으로 접수합니다.",
    icon: ClipboardList,
  },
  {
    href: "/facilities",
    title: "병원 둘러보기",
    description: "접수·대기실부터 검사실·치료실까지 미리 볼 수 있습니다.",
    icon: Building2,
  },
  { href: "/faq", title: "자주 묻는 질문", icon: CircleHelp },
];

export function FirstVisitSection() {
  return (
    <HomeSection id="first-visit" title="처음 오시는 분께">
      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {cards.map(({ href, title, description, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full flex-col gap-3 rounded-lg border border-border bg-card p-5 transition-colors hover:border-main-hover active:border-main-hover focus-visible:ring-2 focus-visible:ring-ring md:p-7"
            >
              <span
                aria-hidden
                className="flex size-16 shrink-0 items-center justify-center self-end rounded-full bg-secondary text-primary md:size-21"
              >
                {/* 아이콘 크기는 디자인 시스템(20·24px) 중 큰 값. 와이어프레임은 34px */}
                <Icon className="size-6" strokeWidth={1.5} />
              </span>
              <span className="font-heading text-heading font-bold text-foreground">
                {title}
              </span>
              {description ? (
                <span className="text-label text-muted-foreground">
                  {description}
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
