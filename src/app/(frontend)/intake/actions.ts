"use server";

import { connection } from "next/server";

import { readIntakeBoard, type IntakeBoardData } from "@/lib/intake/board";
import { getIntakeIsOpen } from "@/lib/intake/settings";

// 글쓰기 버튼을 누른 순간의 접수 열림 여부(PRD 13-2). 목록 화면은 처음 그릴 때의 값을 들고 있어
// 직원이 그 뒤에 스위치를 바꾸면 낡는다. 읽기만 하고 캐시하지 않는다.
export async function checkIntakeOpen(): Promise<boolean> {
  await connection();
  return getIntakeIsOpen();
}

// 게시판 내용만 다시 읽는다(fresh-intake-board.tsx). 브라우저가 기억한 게시판이 다시 떴을 때 뒤에서 부른다.
// 목록 화면과 같은 공개 정보만 돌려준다(PRD 13-1). 재검증 함수를 부르지 않아 브라우저가 기억한 화면은 지우지 않는다.
export async function reloadIntakeBoard(
  requested: number,
): Promise<IntakeBoardData> {
  await connection();
  return readIntakeBoard(requested);
}
