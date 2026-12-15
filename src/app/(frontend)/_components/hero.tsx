import { Clock } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";

import { LinkButton } from "@/components/site/link-button";
import { getBanners, getHomeHero, getIntakeCopy } from "@/lib/content/queries";
import type { IsoDateTime } from "@/lib/content/types";
import { upcomingOpenAt } from "@/lib/intake/next-open";
import { renderStamp } from "@/lib/render-stamp";
import { formatKstDateTime } from "@/lib/kst";
import { PhotoCarousel } from "./photo-carousel";

// 첫 화면. 모바일은 사진이 먼저, 데스크톱은 문장 왼쪽 + 사진 오른쪽(와이어프레임 HomeJFix 비율 0.85 : 1.35).
// 문구는 PRD 11-1 홈 2번. 제목 위 지역 한 줄은 두지 않는다(사용자 결정 2026-11-02). 사진 위치 이름은 사용자 요청으로 뺐다.
// 제목·설명은 getHomeHero(원장·관리자가 관리자 홈 첫 화면에서 고침, 비어 있으면 코드 기본 문구 data/home-hero.ts)에서 읽는다.
// 다음 초진 접수 일시는 초진 접수 화면과 같은 값(getIntakeCopy, 직원이 관리자 초진접수 화면에서 고침)에서 읽는다.
// 사진은 PhotoCarousel(F003)이다.
export async function Hero() {
  const [visible, hero, intakeCopy] = await Promise.all([
    getBanners(),
    getHomeHero(),
    getIntakeCopy(),
  ]);

  return (
    <section aria-labelledby="hero-title">
      <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 side-bar-gutter py-10 md:px-6 md:py-16 lg:grid-cols-[0.85fr_1.35fr] lg:items-center lg:gap-10">
        <div className="flex flex-col items-start gap-4">
          <h1
            id="hero-title"
            className="font-heading text-display-2 font-bold text-foreground md:text-display-1"
          >
            {hero.titleLines.map((line, index) => (
              <span key={index} className="block">
                {line}
              </span>
            ))}
          </h1>
          {/* 한글 낱말이 중간에서 끊기지 않게 낱말 단위로 줄을 바꾼다(예: "뉴로모듈레이 / 션") */}
          <p className="break-keep text-body text-muted-foreground md:text-body-lg">
            {hero.description}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <LinkButton href="/intake">초진 접수 안내</LinkButton>
            <LinkButton href="/location" variant="outline">
              <Clock aria-hidden className="size-5" strokeWidth={1.5} />
              진료시간 보기
            </LinkButton>
          </div>
          <Suspense fallback={null}>
            <NextOpenLine nextOpenAt={intakeCopy.nextOpenAt} />
          </Suspense>
        </div>

        {/* 노출 사진이 0장이면 사진 영역을 숨긴다 */}
        {visible.length > 0 ? <PhotoCarousel banners={visible} /> : null}
      </div>
    </section>
  );
}

// "다음 초진 접수 · {일시}" 한 줄. 지난 일시는 숨기므로 지금 시각이 필요해 요청 시점에 그린다
// (첫 화면은 미리 만든 정적 화면이고 이 줄만 요청마다 채운다). 정해진 일시가 없으면 줄이 없다
async function NextOpenLine({
  nextOpenAt,
}: {
  nextOpenAt: IsoDateTime | null;
}) {
  if (!nextOpenAt) return null;
  await connection();
  const upcoming = upcomingOpenAt(nextOpenAt, renderStamp());
  if (!upcoming) return null;
  return (
    <p className="text-label text-muted-foreground">
      다음 초진 접수 · {formatKstDateTime(upcoming)}
    </p>
  );
}
