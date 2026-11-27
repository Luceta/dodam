"use client";

import Script from "next/script";
import { useRef, useState } from "react";

import { PhotoPlaceholder } from "@/components/site/photo-placeholder";
import { useReadyGate } from "@/components/site/ready-gate";
import { cn } from "@/lib/utils";
import { naverMapsScriptUrl } from "./naver-map-urls";

// 네이버 지도 JavaScript API v3 (오시는 길 지도, PRD 11-1, 사용자 결정 2026-11-05).
// 키는 네이버 클라우드 플랫폼 > Maps > Application 의 Client ID 이고 URL 파라미터 이름은 ncpKeyId 다.
// Application 에서 Dynamic Map 을 켜고, Web 서비스 URL 에 사이트 도메인을 등록해야 한다.
// 키는 서버 페이지가 NAVER_MAP_KEY 를 읽어 넘기고, 지도 스크립트 주소에 실려 브라우저에 보이는 공개 값이다.
// 좌표는 clinic-info 데이터(mapPosition)에서 받는다. 예전에는 geocoder 서브 모듈로 매번 주소를 검색했는데,
// 스크립트 하나와 API 왕복이 더 걸려 지도가 본문보다 늦게 떴다(참고 사이트처럼 좌표를 데이터에 두기로, 2026-11-12 사용자 결정).
// 타일이 한 장씩 채워지는 모습이 보이지 않게, 지도는 투명하게 그려 두고 첫 화면 타일을 다 받으면(tilesloaded) 서서히 보인다.
// 그동안은 무늬 없는 면만 둔다(사용자 결정 2026-11-13). 이벤트가 오지 않아도 TILES_TIMEOUT_MS 뒤에는 보인다.
// 지도를 못 그리면 자리 표시 면(아이콘)이 남는다.

/** 타일을 다 받았다는 이벤트를 기다리는 최대 시간(ms) */
const TILES_TIMEOUT_MS = 3000;

type NaverLatLng = unknown;
type NaverMaps = {
  LatLng: new (lat: number, lng: number) => NaverLatLng;
  Map: new (
    container: HTMLElement,
    options: { center: NaverLatLng; zoom: number },
  ) => unknown;
  Marker: new (options: { map: unknown; position: NaverLatLng }) => unknown;
  Event: {
    once: (target: unknown, eventName: string, listener: () => void) => unknown;
  };
};

declare global {
  interface Window {
    naver?: { maps: NaverMaps };
  }
}

type Position = { lat: number; lng: number };

function NaverMap({
  keyId,
  address,
  position,
}: {
  keyId: string;
  address: string;
  position: Position;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  // 본문 전체를 지도와 함께 보이게 하는 게이트(ready-gate.tsx)에 준비됨을 알린다
  const notifyReady = useReadyGate();

  function fail() {
    setState("failed");
    notifyReady?.();
  }

  function draw() {
    const maps = window.naver?.maps;
    const el = mapRef.current;
    if (!maps || !el) {
      fail();
      return;
    }
    const show = () => {
      setState("ready");
      notifyReady?.();
    };
    window.setTimeout(show, TILES_TIMEOUT_MS);
    const center = new maps.LatLng(position.lat, position.lng);
    const map = new maps.Map(el, { center, zoom: 16 });
    new maps.Marker({ map, position: center });
    maps.Event.once(map, "tilesloaded", show);
  }

  // isolate: 네이버 지도가 저작권·축척 표시에 매기는 높은 z-index 를 이 틀 안에 가둔다.
  // 없으면 모바일 메뉴(머리말 z-40)보다 위에 그려져 메뉴를 열어도 "© NAVER Corp." 줄이 보인다
  return (
    <div className="relative isolate aspect-[4/3] w-full overflow-hidden md:aspect-[16/9] lg:aspect-[4/3] rounded-lg border border-border bg-muted">
      <Script
        src={naverMapsScriptUrl(keyId)}
        strategy="afterInteractive"
        onReady={draw}
        onError={fail}
      />
      {state === "failed" ? (
        <PhotoPlaceholder
          alt="병원 위치 지도 자리"
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : null}
      {/* 네이버 지도는 지도 상자의 class·style 을 덮어쓰므로 서서히 보이기는 바깥 상자에 건다 */}
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none",
          state === "ready" ? "opacity-100" : "opacity-0",
        )}
      >
        {/* 네이버 지도는 컨테이너를 position: relative 로 바꿔 inset 만으로는 높이가 0 이 된다. 크기를 직접 준다 */}
        <div
          ref={mapRef}
          role="region"
          aria-label={`병원 위치 지도: ${address}`}
          className="absolute inset-0 h-full w-full"
        />
      </div>
    </div>
  );
}

export { NaverMap };
