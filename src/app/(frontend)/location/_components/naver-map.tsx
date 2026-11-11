"use client";

import Script from "next/script";
import { useRef, useState } from "react";

import { PhotoPlaceholder } from "@/components/site/photo-placeholder";
import { naverMapsScriptUrl } from "./naver-map-urls";

// 네이버 지도 JavaScript API v3 (오시는 길 지도, PRD 11-1, 사용자 결정 2026-11-05).
// 키는 네이버 클라우드 플랫폼 > Maps > Application 의 Client ID 이고 URL 파라미터 이름은 ncpKeyId 다.
// Application 에서 Dynamic Map 을 켜고, Web 서비스 URL 에 사이트 도메인을 등록해야 한다.
// 키는 서버 페이지가 NAVER_MAP_KEY 를 읽어 넘기고, 지도 스크립트 주소에 실려 브라우저에 보이는 공개 값이다.
// 좌표는 clinic-info 데이터(mapPosition)에서 받는다. 예전에는 geocoder 서브 모듈로 매번 주소를 검색했는데,
// 스크립트 하나와 API 왕복이 더 걸려 지도가 본문보다 늦게 떴다(참고 사이트처럼 좌표를 데이터에 두기로, 2026-11-12 사용자 결정).
// 지도를 못 그리면 자리 표시 면이 그대로 남는다.

type NaverLatLng = unknown;
type NaverMaps = {
  LatLng: new (lat: number, lng: number) => NaverLatLng;
  Map: new (
    container: HTMLElement,
    options: { center: NaverLatLng; zoom: number },
  ) => unknown;
  Marker: new (options: { map: unknown; position: NaverLatLng }) => unknown;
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

  function draw() {
    const maps = window.naver?.maps;
    const el = mapRef.current;
    if (!maps || !el) {
      setState("failed");
      return;
    }
    const center = new maps.LatLng(position.lat, position.lng);
    const map = new maps.Map(el, { center, zoom: 16 });
    new maps.Marker({ map, position: center });
    setState("ready");
  }

  // isolate: 네이버 지도가 저작권·축척 표시에 매기는 높은 z-index 를 이 틀 안에 가둔다.
  // 없으면 모바일 메뉴(머리말 z-40)보다 위에 그려져 메뉴를 열어도 "© NAVER Corp." 줄이 보인다
  return (
    <div className="relative isolate aspect-[4/3] w-full overflow-hidden md:aspect-[16/9] lg:aspect-[4/3] rounded-lg border border-border">
      <Script
        src={naverMapsScriptUrl(keyId)}
        strategy="afterInteractive"
        onReady={draw}
        onError={() => setState("failed")}
      />
      {state !== "ready" ? (
        <PhotoPlaceholder
          alt="병원 위치 지도 자리"
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : null}
      {/* 네이버 지도는 컨테이너를 position: relative 로 바꿔 inset 만으로는 높이가 0 이 된다. 크기를 직접 준다 */}
      <div
        ref={mapRef}
        role="region"
        aria-label={`병원 위치 지도: ${address}`}
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
}

export { NaverMap };
