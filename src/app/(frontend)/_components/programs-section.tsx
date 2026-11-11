import Link from "next/link";

import { Photo } from "@/components/site/photo";
import { programs } from "@/lib/content/data/programs";
import { HomeSection } from "./home-section";

const textLink =
  "inline-flex min-h-11 items-center text-body text-foreground underline underline-offset-4 hover:text-main-hover";

// "약자 (풀이)" 꼴이면 [약자, (풀이)] 두 줄로, 아니면 이름 한 줄로 나눈다
function splitName(name: string) {
  const match = name.match(/^(.+?)\s+(\(.+\))$/);
  return match ? [match[1], match[2]] : [name];
}

// 치료 프로그램 카드 4장(같은 크기) + 자세히 + 진료 안내 링크. 배치는 와이어프레임 HomeJFix:
// "치료 프로그램 자세히"는 제목 줄 오른쪽 글자 링크, 카드 전체가 치료 프로그램 페이지 링크, 모바일도 2열.
export function ProgramsSection() {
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
      <ul className="mt-6 grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-4">
        {programs.map((program) => (
          <li key={program.number}>
            <Link
              href="/programs"
              className="flex h-full flex-col gap-2 rounded-lg border border-border bg-card p-2 transition-colors hover:border-main-hover active:border-main-hover focus-visible:ring-2 focus-visible:ring-ring md:p-4"
            >
              <Photo
                image={program.image}
                sizes="(min-width: 1024px) 240px, 50vw"
                className="aspect-[4/3] w-full"
              />
              {/* "rTMS (경두개자기자극술)"처럼 괄호 풀이가 붙은 이름은 화면 폭과 관계없이 괄호 앞에서 줄을 바꾼다.
                  그래도 한 줄보다 긴 단어는 카드 밖으로 넘치지 않게 그 안에서 끊는다(wrap-anywhere) */}
              <h3 className="text-body font-bold break-keep wrap-anywhere text-foreground md:text-body-lg">
                {splitName(program.name).map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </h3>
              <p className="line-clamp-4 text-label text-muted-foreground">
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
