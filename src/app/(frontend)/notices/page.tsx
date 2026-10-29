import type { Metadata } from "next";
import { PageSkeleton } from "@/components/site/page-skeleton";

export const metadata: Metadata = { title: "공지사항" };

export default function Page() {
  return <PageSkeleton title="공지사항" />;
}
