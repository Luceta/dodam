import Link from "next/link";
import { PageSkeleton } from "@/components/site/page-skeleton";

// 문구는 PRD 11-1 404 페이지. 공통 머리말·꼬리말은 공통 레이아웃 Task 에서 붙는다.
export default function NotFound() {
  return (
    <PageSkeleton title="찾으시는 페이지가 없습니다">
      <p className="mt-2 text-sm font-semibold text-muted-foreground">404</p>
      <p className="mt-4 text-foreground">
        주소가 바뀌었거나 삭제된 페이지입니다.
      </p>
      <p className="mt-6 flex flex-wrap items-center gap-4">
        <Link
          href="/"
          className="font-medium text-primary underline underline-offset-4"
        >
          홈으로
        </Link>
        <a
          href="tel:0318975333"
          className="text-foreground underline underline-offset-4"
        >
          Tel. 031-897-5333
        </a>
      </p>
    </PageSkeleton>
  );
}
