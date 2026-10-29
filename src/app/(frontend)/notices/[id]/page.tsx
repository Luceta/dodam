import { Suspense } from "react";
import { PageSkeleton } from "@/components/site/page-skeleton";

// generateStaticParams 에 줄 값이 아직 없다. id 검증과 notFound() 는 데이터 계약(Task 004) 뒤에 한다.
export default function Page({ params }: PageProps<"/notices/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton title="공지 상세" />}>
      <NoticeDetail params={params} />
    </Suspense>
  );
}

async function NoticeDetail({
  params,
}: Pick<PageProps<"/notices/[id]">, "params">) {
  await params;
  return <PageSkeleton title="공지 상세" />;
}
