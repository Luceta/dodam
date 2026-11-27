"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ReactNode } from "react";

import { LoadingSpinner } from "@/components/site/loading-spinner";
import { cn } from "@/lib/utils";

// 오시는 길 본문을 지도와 함께 한 번에 보여 준다(사용자 결정 2026-11-13).
// 글이 먼저 뜨고 지도가 뒤늦게 채워지면 어색해서, 지도 첫 화면 타일을 다 받을 때까지 본문 전체를 투명하게 둔다.
// 지도가 준비되면(NaverMap 이 알림) 함께 서서히 보인다. 알림이 오지 않아도 GATE_TIMEOUT_MS 뒤에는 보인다.
// 지도 키가 없으면(wait=false) 기다리지 않는다. 스크립트를 끈 브라우저는 <noscript> 스타일로 바로 보인다.

/** 지도를 기다리는 최대 시간(ms). NaverMap 의 TILES_TIMEOUT_MS 와 같다 */
const GATE_TIMEOUT_MS = 3000;

const MapReadyContext = createContext<(() => void) | null>(null);

function MapReadyGate({
  wait,
  children,
}: {
  wait: boolean;
  children: ReactNode;
}) {
  const [ready, setReady] = useState(!wait);
  const markReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(markReady, GATE_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [ready, markReady]);

  return (
    <MapReadyContext value={markReady}>
      <noscript>
        <style>
          {
            "[data-map-gate]{opacity:1!important}[data-map-gate-spinner]{display:none!important}"
          }
        </style>
      </noscript>
      <div className="relative">
        {/* 지도를 0.4초 넘게 기다리면 본문 자리에 로딩 표시가 나타난다 */}
        {!ready ? (
          <div data-map-gate-spinner className="absolute inset-x-0 top-24">
            <LoadingSpinner label="오시는 길" />
          </div>
        ) : null}
        <div
          data-map-gate
          aria-busy={!ready || undefined}
          className={cn(
            "transition-opacity duration-300 motion-reduce:transition-none",
            ready ? "opacity-100" : "opacity-0",
          )}
        >
          {children}
        </div>
      </div>
    </MapReadyContext>
  );
}

/** 지도가 준비됐거나 그리지 못했을 때 부른다. 게이트 밖에서는 아무 일도 하지 않는다 */
function useMapReady() {
  return useContext(MapReadyContext);
}

export { MapReadyGate, useMapReady };
