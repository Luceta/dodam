"use client";

import Script from "next/script";
import { useRef, useState } from "react";

import { PhotoPlaceholder } from "@/components/site/photo-placeholder";

// 네이버 지도 JavaScript API v3 (오시는 길 지도, PRD 11-1, 사용자 결정 2026-11-05).
// 키는 네이버 클라우드 플랫폼 > Maps > Application 의 Client ID 이고 URL 파라미터 이름은 ncpKeyId 다.
// Application 에서 Dynamic Map 과 Geocoding 을 켜고, Web 서비스 URL 에 사이트 도메인을 등록해야 한다.
// 키는 서버 페이지가 NAVER_MAP_KEY 를 읽어 넘기고, 지도 스크립트 주소에 실려 브라우저에 보이는 공개 값이다. 좌표는 코드에 적지 않고 geocoder 서브 모듈의
// 주소 검색으로 찾는다. 지도를 못 그리면 자리 표시 면이 그대로 남는다.

type NaverLatLng = unknown;
type NaverMaps = {
  // 서브 모듈(geocoder)까지 다 받았는지. 비동기로 읽으면 onJSContentLoaded 로 기다린다
  jsContentLoaded?: boolean;
  onJSContentLoaded?: () => void;
  LatLng: new (lat: number, lng: number) => NaverLatLng;
  Map: new (
    container: HTMLElement,
    options: { center: NaverLatLng; zoom: number },
  ) => unknown;
  Marker: new (options: { map: unknown; position: NaverLatLng }) => unknown;
  Service?: {
    Status: { OK: unknown };
    geocode: (
      options: { query: string },
      callback: (
        status: unknown,
        response: { v2: { addresses: { x: string; y: string }[] } },
      ) => void,
    ) => void;
  };
};

declare global {
  interface Window {
    naver?: { maps: NaverMaps };
  }
}

// 주소 검색은 도로명 주소(…로 20)까지만 넣는다. 건물명·동·호수가 붙으면 결과가 없을 수 있다
function roadAddressOf(address: string) {
  return address.match(/^.*?(로|길)\s?\d+(-\d+)?/)?.[0] ?? address;
}

function NaverMap({ keyId, address }: { keyId: string; address: string }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  function draw() {
    const maps = window.naver?.maps;
    const service = maps?.Service;
    const el = mapRef.current;
    if (!maps || !service || !el) {
      setState("failed");
      return;
    }
    service.geocode({ query: roadAddressOf(address) }, (status, response) => {
      // x 는 경도, y 는 위도다
      const found = response?.v2?.addresses?.[0];
      if (status !== service.Status.OK || !found) {
        setState("failed");
        return;
      }
      const position = new maps.LatLng(
        Number.parseFloat(found.y),
        Number.parseFloat(found.x),
      );
      const map = new maps.Map(el, { center: position, zoom: 16 });
      new maps.Marker({ map, position });
      setState("ready");
    });
  }

  function handleReady() {
    const maps = window.naver?.maps;
    if (!maps) {
      setState("failed");
      return;
    }
    if (maps.jsContentLoaded) draw();
    else maps.onJSContentLoaded = draw;
  }

  // isolate: 네이버 지도가 저작권·축척 표시에 매기는 높은 z-index 를 이 틀 안에 가둔다.
  // 없으면 모바일 메뉴(머리말 z-40)보다 위에 그려져 메뉴를 열어도 "© NAVER Corp." 줄이 보인다
  return (
    <div className="relative isolate aspect-[4/3] w-full overflow-hidden md:aspect-[16/9] lg:aspect-[4/3] rounded-lg border border-border">
      <Script
        src={`https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(keyId)}&submodules=geocoder`}
        strategy="afterInteractive"
        onReady={handleReady}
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
