// 구글·네이버 검색 소유 확인 코드(사용자 결정 2026-11-08: DB·관리자 화면 없이 코드에 둔다).
// 병원이 도메인을 붙이고 구글 Search Console·네이버 서치어드바이저에 사이트를 등록하면 받는 HTML 태그의 content 값만 넣는다.
// 예: <meta name="naver-site-verification" content="abc123" /> → naver: "abc123"
// 값을 넣고 커밋·배포하면 공개 화면 head 에 태그가 나간다. 비어 있으면 태그를 내보내지 않는다.
export const searchVerification = {
  google: "",
  naver: "",
} as const
