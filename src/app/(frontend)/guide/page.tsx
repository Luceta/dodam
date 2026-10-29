import type { Metadata } from "next";
import { PageSkeleton } from "@/components/site/page-skeleton";

export const metadata: Metadata = { title: "진료 안내" };

export default function Page() {
  return <PageSkeleton title="진료 안내" />;
}
