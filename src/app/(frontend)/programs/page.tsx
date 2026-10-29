import type { Metadata } from "next";
import { PageSkeleton } from "@/components/site/page-skeleton";

export const metadata: Metadata = { title: "치료 프로그램" };

export default function Page() {
  return <PageSkeleton title="치료 프로그램" />;
}
