import type { Metadata } from "next";
import Link from "next/link";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { equipment } from "@/lib/dummy/facilities";
import { FacilityGallery } from "./_components/facility-gallery";

export const metadata: Metadata = { title: "내부시설" };

// 내부시설(F010). 구역 탭과 썸네일로 사진을 선택하고 큰 사진을 누르면 확대해서 본다.
// 구역 설명·장비 목록은 확인 필요 35번이다(HRV 는 원문 근거 없음).
export default function Page() {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 md:py-10 md:pl-[4.2vw] md:pr-[5.5vw]"
    >
      <Breadcrumb items={[{ label: "내부시설" }]} />
      <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground md:text-display-1">
        내부시설
      </h1>
      <p className="mt-2 text-body text-muted-foreground">
        처음 오시는 분도 병원 내부 공간을 미리 둘러보실 수 있습니다.
      </p>

      <FacilityGallery />

      <section aria-labelledby="equipment-title" className="mt-14">
        <h2
          id="equipment-title"
          className="font-heading text-heading font-bold text-foreground"
        >
          검사·치료 장비
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {equipment.map((item) => (
            <li key={item.name}>
              <Link
                href="/programs"
                className="group flex h-full flex-col rounded-lg border border-border bg-card p-4 transition-colors hover:border-main-hover active:border-main-hover focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  aria-hidden="true"
                  className="mb-3 aspect-[2/1] w-full rounded-sm bg-muted"
                />
                <span className="text-body-lg font-bold text-foreground">
                  {item.name}
                </span>
                <span className="mt-1 text-label text-foreground">
                  {item.description}
                </span>
                <span className="mt-auto pt-3 text-label text-primary underline underline-offset-4 transition-colors group-hover:text-main-hover">
                  치료 프로그램에서 보기
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
