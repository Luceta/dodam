// 네이버 지도 스크립트 주소. 서버 페이지(미리 받기)와 지도 컴포넌트(실제 불러오기)가 같은 주소를 써야
// 미리 받은 파일을 그대로 다시 쓴다. 클라이언트 컴포넌트 파일에 두면 서버에서 값으로 읽을 수 없어 따로 둔다.
export function naverMapsScriptUrl(keyId: string) {
  return `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(keyId)}`;
}

// 주소 검색(geocoder) 서브 모듈. maps.js 의 submodules 파라미터로 받지 않고 따로 불러온다(naver-map.tsx 설명)
export const naverGeocoderScriptUrl =
  "https://oapi.map.naver.com/openapi/v3/maps-geocoder.js";
