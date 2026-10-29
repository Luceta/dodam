import {
  NotFoundContent,
  notFoundMetadata,
} from "@/components/site/not-found-content";

// notFound() 를 부른 경로(예: /doctors/9)의 404 화면. 공통 머리말·꼬리말·고정 바는 (frontend) 레이아웃이 붙인다.
// 제목은 global-not-found 와 같게 둔다(이전에는 레이아웃 기본 제목 "도담정신건강의학과"가 보였다).
export const metadata = notFoundMetadata;

export default function NotFound() {
  return <NotFoundContent />;
}
