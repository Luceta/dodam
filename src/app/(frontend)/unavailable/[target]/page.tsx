import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { noIndexRobots } from "@/lib/metadata";

// DB 를 못 읽어 화면을 그릴 수 없을 때 Proxy(src/proxy.ts)가 rewrite 하는 자리. 주소창의 주소는 그대로다.
// 늘 오류를 던져 상태 코드 500 과 오류 화면을 보낸다. 레이아웃까지 DB 를 못 읽으면 app/global-error.tsx, 아니면 error.tsx 다. 다시 시도를 누르면 원래 주소를 다시 읽는다.
// 공지 상세 페이지에서 던지면 미리 만들어 둔 정적 셸이 먼저 200 으로 나가 상태 코드를 바꿀 수 없다(next 문서 loading.md "Status codes").
// 이 경로는 아래 "none" 만 빌드 때 만들고(404), 나머지 값은 정적 셸이 없어 요청 때 그린 결과가 상태 코드가 된다.
export const metadata: Metadata = { robots: noIndexRobots };

export function generateStaticParams() {
  return [{ target: "none" }];
}

export default async function Page({
  params,
}: PageProps<"/unavailable/[target]">) {
  const { target } = await params;
  if (target !== "notice") notFound();
  throw new Error("DB 를 읽지 못해 공지를 보일 수 없습니다.");
}
