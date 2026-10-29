import type { Metadata } from "next";
import { PageSkeleton } from "@/components/site/page-skeleton";

export const metadata: Metadata = { title: "초진 접수 글쓰기" };

export default function Page() {
  return <PageSkeleton title="초진 접수 글쓰기" />;
}
