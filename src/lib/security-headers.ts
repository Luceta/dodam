// 모든 응답에 붙이는 브라우저 보안 헤더(next.config.ts headers()). Next·Payload 를 import 하지 않는 순수 함수로 둔다(단위 테스트로 확인).
// - 바로 막는 것: 다른 사이트가 우리 화면(특히 관리자)을 끼워 넣기, 파일 형식 속이기, 폼을 다른 사이트로 보내기, 플러그인, <base> 바꾸기
// - 기록만 하는 것(Report-Only): 스크립트·사진·연결의 허용 목록. 차단하지 않고 위반을 브라우저 콘솔에만 남긴다.
//   운영에서 지도·관리자 화면·사진 올리기에 위반이 없는 것을 본 뒤 Content-Security-Policy 로 옮긴다
// - nonce 는 쓰지 않는다. nonce 는 모든 화면을 요청마다 그려야 해서 Cache Components 의 정적 셸과 함께 쓸 수 없다
//   (next 문서 content-security-policy.md "Static vs Dynamic Rendering with CSP"). 그래서 'unsafe-inline' 이 남고,
//   이 목록은 바깥 스크립트를 막을 뿐 페이지 안에 끼워 넣은 스크립트까지 막지는 못한다

type Header = { key: string; value: string }

// 네이버 지도(오시는 길): 스크립트·타일·표시 이미지의 도메인(2026-12-25 운영 화면에서 확인)
const NAVER_MAP = ["https://*.map.naver.com", "https://*.pstatic.net"]
// 지도 스크립트가 네이버로 보내는 자체 오류 기록
const NAVER_MAP_LOG = "https://*.nelo.navercorp.com"
// http 로 여는 개발 서버에서는 지도가 다른 http 도메인을 쓴다. 운영에는 넣지 않는다
const NAVER_MAP_DEV = [
  "http://*.map.naver.com",
  "http://*.map.naver.net",
  "http://static.naver.net",
]

/** 주소에서 출처만. 비었거나 주소가 아니면 넣지 않는다(잘못된 값은 media-storage.ts 가 알린다) */
function originsOf(urls: readonly (string | undefined)[]): string[] {
  const origins = urls.flatMap((url) => {
    const value = url?.trim()
    return value && URL.canParse(value) ? [new URL(value).origin] : []
  })
  return [...new Set(origins)]
}

const policy = (directives: Record<string, readonly string[]>) =>
  Object.entries(directives)
    .map(([name, sources]) => [name, ...sources].join(" "))
    .join("; ")

export function securityHeaders(options: {
  isDev: boolean
  /** 사진 공개 주소(MEDIA_PUBLIC_URL). 관리자 화면이 사진을 바로 읽는다 */
  mediaPublicUrl?: string
  /** 사진 올리기 주소(S3_ENDPOINT). 관리자 브라우저가 bucket 으로 바로 올린다 */
  mediaUploadUrl?: string
}): Header[] {
  const { isDev, mediaPublicUrl, mediaUploadUrl } = options
  const naverMap = isDev ? [...NAVER_MAP, ...NAVER_MAP_DEV] : NAVER_MAP
  const enforced = policy({
    "frame-ancestors": ["'self'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "object-src": ["'none'"],
  })
  const reportOnly = policy({
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      // 개발 서버의 React 오류 표시가 eval 을 쓴다. 운영에는 넣지 않는다
      ...(isDev ? ["'unsafe-eval'"] : []),
      ...naverMap,
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "font-src": ["'self'", "data:"],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      ...naverMap,
      // Payload 관리자 계정 그림의 기본값
      "https://www.gravatar.com",
      ...originsOf([mediaPublicUrl]),
    ],
    "connect-src": [
      "'self'",
      ...naverMap,
      NAVER_MAP_LOG,
      ...originsOf([mediaPublicUrl, mediaUploadUrl]),
    ],
  })
  return [
    { key: "Content-Security-Policy", value: enforced },
    { key: "Content-Security-Policy-Report-Only", value: reportOnly },
    // frame-ancestors 를 모르는 오래된 브라우저용
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  ]
}
