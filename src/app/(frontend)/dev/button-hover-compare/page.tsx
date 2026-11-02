import { Clock } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LinkButton } from "@/components/site/link-button";

// 테두리 버튼(진료시간 보기) hover 색 비교 화면(개발 서버 전용, production 은 404).
// /dev/side-bar-compare 와 같은 방식이다. 초진 접수(main 채움)와 hover 가 겹치지 않는 색을 고른다.
const isProduction = process.env.NODE_ENV === "production";

export const metadata: Metadata = isProduction
  ? {}
  : { title: "테두리 버튼 hover 비교", robots: { index: false } };

// hover: 실제로 마우스를 올렸을 때, locked: hover 상태를 평상시에 고정한 사본
const variants = [
  {
    title: "현재: 진한 세이지 채움",
    note: "main-hover 채움 · 초진 접수 hover 와 같은 색",
    hover: "",
    locked:
      "border-main-hover bg-main-hover text-primary-foreground hover:border-main-hover",
  },
  {
    title: "1안: 스톤 바탕 + 진한 테두리",
    note: "surface-tint(스톤) 바탕 · ink 테두리·글자 · 메뉴 hover 와 같은 스톤",
    hover:
      "hover:border-foreground hover:bg-accent hover:text-foreground active:border-foreground active:bg-accent active:text-foreground",
    locked:
      "border-foreground bg-accent text-foreground hover:border-foreground hover:bg-accent hover:text-foreground",
  },
  {
    title: "2안: 러스트 테두리·글자",
    note: "brand-accent-text(러스트, 대비 4.51) · 흰 바탕 유지(러스트는 바탕에 쓰지 않음)",
    hover:
      "hover:border-brand-accent-text hover:bg-card hover:text-brand-accent-text active:border-brand-accent-text active:bg-card active:text-brand-accent-text",
    locked:
      "border-brand-accent-text text-brand-accent-text hover:border-brand-accent-text hover:bg-card hover:text-brand-accent-text",
  },
] as const;

function ButtonPair({
  intakeClassName,
  hoursClassName,
}: {
  intakeClassName?: string;
  hoursClassName: string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <LinkButton href="/intake" className={intakeClassName}>
        초진 접수 안내
      </LinkButton>
      <LinkButton href="/location" variant="outline" className={hoursClassName}>
        <Clock aria-hidden className="size-5" strokeWidth={1.5} />
        진료시간 보기
      </LinkButton>
    </div>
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
        테두리 버튼 hover 비교
      </h1>
      <p className="mt-2 text-body text-muted-foreground">
        위 줄은 마우스를 올려 보는 실제 버튼이고, 아래 줄은 두 버튼 모두 hover
        상태를 고정한 모습입니다. 다크 모드는 기기 화면 설정을 바꾸면 보입니다.
      </p>
      <ul className="mt-8 grid gap-6 lg:grid-cols-3">
        {variants.map(({ title, note, hover, locked }) => (
          <li
            key={title}
            className="flex flex-col gap-4 rounded-lg border border-border bg-background p-4"
          >
            <div>
              <h2 className="text-body font-bold text-foreground">{title}</h2>
              <p className="mt-1 text-caption text-muted-foreground">{note}</p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-caption text-muted-foreground">평상시</p>
              <ButtonPair hoursClassName={hover} />
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-caption text-muted-foreground">hover 고정</p>
              <ButtonPair
                intakeClassName="bg-main-hover"
                hoursClassName={locked}
              />
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
