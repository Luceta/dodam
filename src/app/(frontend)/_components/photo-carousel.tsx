"use client";

import { useEffect, useState } from "react";

import { Photo } from "@/components/site/photo";
import type { Banner } from "@/lib/content/types";
import { cn } from "@/lib/utils";

// 홈 사진 캐러셀(PRD F003). 페이드로 넘기고 일시정지 버튼은 두지 않는다(사용자 결정 2026-10-27, WCAG 2.2.2 위험은 확인 필요 22번).
// 마우스를 올리거나 안에 키보드 포커스가 있으면 멈추고, 탭이 보이지 않을 때도 멈춘다(PRD 6장, WCAG 2.2.2 보완).
// 마우스를 치우면 다시 넘어간다.
// prefers-reduced-motion 이면 자동으로 넘기지 않고 첫 장에 머문다(점으로 직접 넘길 수는 있다).
// 사진 아래 점은 사진 위치 이름을 읽어 준다. 위치 이름 글자는 사용자 요청으로 화면에 쓰지 않는다.
// 점은 작게(6px, 현재 장은 16px 막대) 그리고 사진 가운데 아래에 붙인다. 누르는 영역은 44px 를 유지하되
// 겉으로는 점만 보이게 하고, 키보드 포커스 표시도 점 둘레에만 그린다(사용자 요청 2026-11-05).
// 누르는 영역은 가로 28px·세로 44px 다(사용자 결정 2026-11-05, WCAG 2.5.8 최소 24px 충족).

/** 넘김 간격(ms). 현재 홈페이지와 같은 5초 [사용자 결정 2026-11-05, 확인 필요 21번 답] */
const INTERVAL_MS = 5000;

function PhotoCarousel({ banners }: { banners: readonly Banner[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    const visibility = () => setHidden(document.hidden);
    update();
    visibility();
    media.addEventListener("change", update);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      media.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const auto = banners.length > 1 && !paused && !reducedMotion && !hidden;
  useEffect(() => {
    if (!auto) return;
    const timer = window.setInterval(
      () => setCurrent((index) => (index + 1) % banners.length),
      INTERVAL_MS,
    );
    return () => window.clearInterval(timer);
  }, [auto, banners.length]);

  return (
    <div
      className="order-first flex flex-col lg:order-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setPaused(false);
      }}
    >
      <div className="relative aspect-[4/3] w-full">
        {banners.map((banner, index) => (
          <div
            key={banner.id}
            aria-hidden={index !== current}
            className={cn(
              "absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none",
              index === current ? "opacity-100" : "opacity-0",
            )}
          >
            <Photo
              image={banner.image}
              priority={index === 0}
              sizes="(min-width: 1024px) 600px, 100vw"
              className="h-full w-full"
            />
          </div>
        ))}
      </div>
      {banners.length > 1 ? (
        <ol
          aria-label="사진 위치"
          className="-mb-2 flex items-center justify-center"
        >
          {banners.map((banner, index) => (
            <li key={banner.id}>
              <button
                type="button"
                aria-label={`${banner.locationLabel} 사진 보기`}
                aria-current={index === current ? "true" : undefined}
                onClick={() => setCurrent(index)}
                className="group flex h-11 w-7 items-center justify-center outline-none"
              >
                <span
                  aria-hidden
                  className={cn(
                    "block h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none",
                    "group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-ring",
                    index === current
                      ? "w-4 bg-primary"
                      : "w-1.5 bg-input group-hover:bg-muted-foreground",
                  )}
                />
              </button>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

export { PhotoCarousel };
