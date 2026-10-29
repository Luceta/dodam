import type { Metadata } from "next";
import { PageSkeleton } from "@/components/site/page-skeleton";

export const metadata: Metadata = { title: "내부시설" };

export default function Page() {
  return <PageSkeleton title="내부시설" />;
}
