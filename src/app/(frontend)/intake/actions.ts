"use server";

import { connection } from "next/server";

import { getIntakeIsOpen } from "@/lib/intake/settings";

// 글쓰기 버튼을 누른 순간의 접수 열림 여부(PRD 13-2). 목록 화면은 처음 그릴 때의 값을 들고 있어
// 직원이 그 뒤에 스위치를 바꾸면 낡는다. 읽기만 하고 캐시하지 않는다.
export async function checkIntakeOpen(): Promise<boolean> {
  await connection();
  return getIntakeIsOpen();
}
