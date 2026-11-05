"use client";

import Script from "next/script";
import { useRef, useState } from "react";

import { PhotoPlaceholder } from "@/components/site/photo-placeholder";

// 카카오맵 JavaScript API (오시는 길 지도, PRD 11-1, 사용자 결정 2026-11-03).
// 키는 카카오 개발자 콘솔의 "JavaScript 키"이고, 앱 설정 > 플랫폼 > Web 에 사이트 도메인을 등록해야 한다.
// 브라우저에 노출되는 공개 값이라 NEXT_PUBLIC_ 이다. 좌표는 코드에 적지 않고 services 라이브러리의
// 주소 검색(Geocoder)으로 찾는다. 지도를 못 그리면 자리 표시 면이 그대로 남는다.

type KakaoLatLng = unknown;
type KakaoMaps = {
  load: (callback: () => void) => void;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  Map: new (
    container: HTMLElement,
    options: { center: KakaoLatLng; level: number },
  ) => unknown;
  Marker: new (options: { map: unknown; position: KakaoLatLng }) => unknown;
  services: {
    Status: { OK: string };
    Geocoder: new () => {
      addressSearch: (
        query: string,
        callback: (result: { x: string; y: string }[], status: string) => void,
      ) => void;
    };
  };
};

declare global {
  interface Window {
    kakao?: { maps: KakaoMaps };
  }
}

// 주소 검색은 도로명 주소(…로 20)까지만 넣는다. 건물명·동·호수가 붙으면 결과가 없을 수 있다
function roadAddressOf(address: string) {
  return address.match(/^.*?(로|길)\s?\d+(-\d+)?/)?.[0] ?? address;
}

function KakaoMap({ appKey, address }: { appKey: string; address: string }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  function draw() {
    const kakao = window.kakao;
    if (!kakao?.maps) {
      setState("failed");
      return;
    }
    // autoload=false 라 load 안에서 지도를 만든다
    kakao.maps.load(() => {
      const el = mapRef.current;
      if (!el) return;
      const geocoder = new kakao.maps.services.Geocoder();
      geocoder.addressSearch(roadAddressOf(address), (result, status) => {
        const found = result[0];
        if (status !== kakao.maps.services.Status.OK || !found) {
          setState("failed");
          return;
        }
        const position = new kakao.maps.LatLng(
          Number.parseFloat(found.y),
          Number.parseFloat(found.x),
        );
        const map = new kakao.maps.Map(el, { center: position, level: 3 });
        new kakao.maps.Marker({ map, position });
        setState("ready");
      });
    });
  }

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden md:aspect-[16/9] lg:aspect-[4/3] rounded-lg border border-border">
      <Script
        src={`https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&libraries=services&autoload=false`}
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
      <div
        ref={mapRef}
        role="region"
        aria-label={`병원 위치 지도: ${address}`}
        className="absolute inset-0"
      />
    </div>
  );
}

export { KakaoMap };
