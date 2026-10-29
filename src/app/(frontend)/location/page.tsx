import type { Metadata } from "next";
import { PageSkeleton } from "@/components/site/page-skeleton";

export const metadata: Metadata = { title: "오시는 길" };

export default function Page() {
  return <PageSkeleton title="오시는 길" />;
}
