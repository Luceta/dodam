import { Suspense } from "react";
import { PageSkeleton } from "@/components/site/page-skeleton";

// generateStaticParams 에 줄 값이 아직 없다. publicId 검증과 notFound() 는 접수 기능 Task 에서 한다.
export default function Page({ params }: PageProps<"/intake/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton title="초진 접수 글 보기" />}>
      <IntakeView params={params} />
    </Suspense>
  );
}

async function IntakeView({
  params,
}: Pick<PageProps<"/intake/[id]">, "params">) {
  await params;
  return <PageSkeleton title="초진 접수 글 보기" />;
}
