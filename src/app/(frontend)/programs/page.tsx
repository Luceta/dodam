import type { Metadata } from "next";
import Link from "next/link";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { Photo } from "@/components/site/photo";
import { ProgramName } from "@/components/site/program-name";
import { PhotoGate } from "@/components/site/ready-gate";
import { getTreatmentPrograms } from "@/lib/content/queries";
import { pageMetadata } from "@/lib/metadata";
import { cn } from "@/lib/utils";

// 설명은 프로그램 이름이다(직원이 관리 화면에서 고친 값)
export async function generateMetadata(): Promise<Metadata> {
  const programs = await getTreatmentPrograms();
  return pageMetadata({
    title: "치료 프로그램",
    description: programs.map((program) => program.name).join(", "),
    path: "/programs",
  });
}

// 치료 프로그램(F009). 데스크톱은 사진·글이 좌우로 번갈아 나오고 모바일은 한 열이다. 사진 비율은 4:3 으로 통일한다.
// 사진·이름·설명·"이런 분께"는 직원이 관리 화면(/admin/programs)에서 고친다. "이런 분께"가 비면 그 줄을 두지 않는다.
// 하단 "초진 접수 안내" 버튼은 두지 않는다(2026-11-03 사용자 지시, 진료 안내와 같다). 내부시설 글 링크는 남긴다.
export default async function Page() {
  const programs = await getTreatmentPrograms();
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      {/* 첫 프로그램 사진과 본문을 한 번에 보여 준다 */}
      <PhotoGate wait={programs[0]?.image.src ? 1 : 0} label="치료 프로그램">
        <Breadcrumb items={[{ label: "치료 프로그램" }]} />
        <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground">
          치료 프로그램
        </h1>

        <ol className="mt-10 flex flex-col gap-12">
          {programs.map((program, index) => (
            <li
              key={program.number}
              className={cn(
                "grid items-center gap-6 lg:grid-cols-2 lg:gap-12",
                index % 2 === 1 && "lg:[&>*:first-child]:order-last",
              )}
            >
              <Photo
                image={program.image}
                className="aspect-[4/3] w-full"
                priority={index === 0}
              />
              <div className="flex flex-col gap-3">
                <p className="font-heading text-display-2 font-bold text-brand-accent-text">
                  {program.number}
                </p>
                <h2 className="font-heading text-heading font-bold text-foreground">
                  <ProgramName name={program.name} />
                </h2>
                {/* 관리 화면에서 넣은 줄바꿈을 그대로 보인다 */}
                <p className="text-body whitespace-pre-line text-foreground">
                  {program.description}
                </p>
                {program.target ? (
                  <p className="text-body text-foreground">
                    <span className="font-medium">이런 분께 </span>
                    {program.target}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-14 flex flex-col items-start gap-3">
          <Link
            href="/facilities"
            className="inline-flex min-h-11 items-center text-body text-foreground underline underline-offset-4"
          >
            검사·치료 장비가 있는 공간은 내부시설에서 보기
          </Link>
        </div>
      </PhotoGate>
    </main>
  );
}
