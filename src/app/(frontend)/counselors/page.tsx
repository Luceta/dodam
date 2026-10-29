import type { Metadata } from "next";
import { PageSkeleton } from "@/components/site/page-skeleton";

export const metadata: Metadata = { title: "상담진" };

export default function Page() {
  return <PageSkeleton title="상담진" />;
}
