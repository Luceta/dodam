import Link from "next/link";

import { Photo } from "@/components/site/photo";
import { ProgramName } from "@/components/site/program-name";
import { getTreatmentPrograms } from "@/lib/content/queries";
import { cn } from "@/lib/utils";
import { HomeSection } from "./home-section";

/** 넓은 화면(1024px 이상)의 한 줄 칸 수. 이보다 많으면 768px 이상에서 가로로 밀어 넘긴다 */
const ROW_COLUMNS = 4;

const textLink =
  "inline-flex min-h-11 items-center text-body text-foreground underline underline-offset-4 hover:text-main-hover";

// 치료 프로그램 카드(같은 크기) + 자세히 + 진료 안내 링크. 배치는 와이어프레임 HomeJFix:
// "치료 프로그램 자세히"는 제목 줄 오른쪽 글자 링크, 카드 전체가 치료 프로그램 페이지 링크.
export async function ProgramsSection() {
  const programs = await getTreatmentPrograms();
  const scrolls = programs.length > ROW_COLUMNS;
  return (
    <HomeSection
      id="programs"
      title="치료 프로그램"
      aside={
        <Link href="/programs" className={textLink}>
          치료 프로그램 자세히
        </Link>
      }
    >
      {/* 프로그램 수는 정해 두지 않는다(어드민에서 더하고 뺀다, 2026-12-23). 의료진 구역과 같은 방식으로 밀어 넘긴다(버튼 없음, 스크롤바 숨김).
          - 모바일: 개수와 관계없이 한 줄 가로 넘김. 카드 192px 이라 둘째 카드가 반쯤 걸쳐 보여 넘길 수 있다는 게 드러난다(사용자 결정 2026-12-23).
            scroll-px-4 가 없으면 snap 이 첫 카드를 화면 왼쪽 끝(여백 0)에 붙인다
          - 768px 이상: 4개 이하는 예전처럼 격자(768px 2열, 1024px 4열), 5개 이상이면 카드 크기는 그대로 두고 한 줄로 넘긴다 */}
      <ul
        className={cn(
          "-mx-4 mt-6 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:scroll-px-0 md:px-0 [&::-webkit-scrollbar]:hidden",
          !scrolls &&
            "md:grid md:grid-cols-2 md:overflow-visible md:pb-0 lg:grid-cols-4",
        )}
      >
        {programs.map((program) => (
          <li
            key={program.number}
            className={cn(
              "w-48 shrink-0 snap-start",
              // 768px 이상에서 넘길 때도 한 장 폭은 격자 한 칸과 같다(768px: 간격 16px 하나를 뺀 1/2, 1024px: 간격 세 개를 뺀 1/4)
              scrolls
                ? "md:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-3rem)/4)]"
                : "md:w-auto",
            )}
          >
            <Link
              href="/programs"
              className="flex h-full flex-col gap-2 rounded-lg border border-border bg-card p-2 transition-colors hover:border-main-hover active:border-main-hover focus-visible:ring-2 focus-visible:ring-ring md:p-4"
            >
              <Photo
                image={program.image}
                sizes="(min-width: 1024px) 240px, (min-width: 768px) 50vw, 192px"
                className="aspect-[4/3] w-full"
              />
              {/* 괄호 풀이는 모바일에서만 다음 줄로 내린다(ProgramName). 그래도 한 줄보다 긴 단어는 카드 밖으로 넘치지 않게 그 안에서 끊는다(wrap-anywhere) */}
              <h3 className="text-body font-bold break-keep wrap-anywhere text-foreground md:text-body-lg">
                <ProgramName name={program.name} />
              </h3>
              <p className="line-clamp-4 text-label whitespace-pre-line text-muted-foreground">
                {program.description}
              </p>
              {program.target ? (
                <p className="mt-auto text-label font-medium text-primary">
                  {program.target}
                </p>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
      {/* 질문 자체가 진료 안내 링크다. 대시·"진료 안내 보기"·화살표는 두지 않는다(2026-11-03 사용자 결정) */}
      <Link href="/guide" className={`mt-4 ${textLink}`}>
        정신건강의학과는 어떤 때 방문할까요?
      </Link>
    </HomeSection>
  );
}
