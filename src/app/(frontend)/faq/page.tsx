import type { Metadata } from "next";
import { PageSkeleton } from "@/components/site/page-skeleton";

export const metadata: Metadata = { title: "자주 묻는 질문" };

export default function Page() {
  return <PageSkeleton title="자주 묻는 질문" />;
}
