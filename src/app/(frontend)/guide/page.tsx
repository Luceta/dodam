import type { Metadata } from "next";
import Link from "next/link";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { careAreas } from "@/lib/content/data/care-areas";
import { pageMetadata } from "@/lib/metadata";

// 설명은 페이지 제목 문장 + 진료 영역 이름(care-areas.ts)이다
export const metadata: Metadata = pageMetadata({
  title: "진료 안내",
  description: `정신건강의학과는 어떤 때 방문할까요? ${careAreas.map((area) => area.title).join(", ")}`,
  path: "/guide",
});

// 진료 안내(F008). 제목 → 영역 바로가기 → 영역별 증상 목록(PRD 11-1 진료 안내).
// 아래 "치료 프로그램 보기"·"초진 접수 안내" 버튼은 두지 않는다(2026-11-03 사용자 지시. 머리말 메뉴·초진 접수 버튼과 겹친다).
// 영역 바로가기(둥근 칩)는 PRD F008 대로 둔다(2026-11-03 사용자 지시로 복원). hover 는 진한 테두리 대신 오른쪽 고정 바처럼 대표색(main)으로 칠한다. 묶음 구분은 수집본 추정이라 확인 필요 33번이다.
// 카드 제목은 heading 토큰 굵기(400) 그대로, 카드 높이는 내용만큼(items-start)이라 짧은 영역에 빈칸이 생기지 않는다.

export default function Page() {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      <Breadcrumb items={[{ label: "진료 안내" }]} />
      <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground">
        정신건강의학과는 어떤 때 방문할까요?
      </h1>

      <nav aria-label="진료 영역 바로가기" className="mt-6">
        <ul className="flex flex-wrap gap-2">
          {careAreas.map((area) => (
            <li key={area.id}>
              <Link
                href={`#${area.id}`}
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-body text-foreground transition-colors duration-200 hover:border-primary hover:bg-primary hover:text-primary-foreground active:border-primary active:bg-primary active:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                {area.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {careAreas.map((area) => (
          <section
            key={area.id}
            id={area.id}
            aria-labelledby={`${area.id}-heading`}
            className="scroll-mt-24 rounded-lg border border-border bg-card p-4 text-card-foreground md:p-6"
          >
            <h2
              id={`${area.id}-heading`}
              className="font-heading text-heading text-foreground"
            >
              {area.title}
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-body text-foreground">
              {area.symptoms.map((symptom) => (
                <li key={symptom}>{symptom}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
