import {
  NotFoundContent,
  notFoundMetadata,
} from "@/components/site/not-found-content";
import { FontLoader } from "@/components/site/font-loader";
import { SiteShell } from "@/components/site/site-shell";
import { cn } from "@/lib/utils";
import "./(frontend)/globals.css";

// 어느 경로와도 맞지 않는 주소의 404 화면(PRD 13-5, 확인 필요 32번).
// 루트 레이아웃이 (frontend)·(payload) 둘이라 한 레이아웃으로 만들 수 없어 Next 의 global-not-found 를 쓴다.
// 레이아웃을 거치지 않으므로 <html>·폰트·globals.css 를 여기서 직접 넣고, 공통 틀은 SiteShell 을 같이 쓴다.
// 서버 컴포넌트로 정적 HTML 이 되어 JS 없이도 머리말·꼬리말·404 문구가 보인다.
export const metadata = notFoundMetadata;

export default function GlobalNotFound() {
  return (
    <html lang="ko" className={cn("h-full", "antialiased", "font-sans")}>
      <head>
        <FontLoader />
      </head>
      <body className="min-h-full flex flex-col pb-14 xl:pb-0">
        <SiteShell>
          <NotFoundContent />
        </SiteShell>
      </body>
    </html>
  );
}
