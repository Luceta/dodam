"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import type { ReactNode } from "react";

import type { IntakeCopy } from "@/lib/content/types";
import type { IntakeBoardData } from "@/lib/intake/board";
import { reloadIntakeBoard } from "../actions";
import { IntakeBoard } from "./intake-board";

// 초진 접수 게시판을 "기억한 화면 먼저, 뒤에서 새로 받기"로 보여 준다(사용자 결정 2026-11-14).
// 브라우저는 이 화면을 5분 동안 기억한다(page.tsx 의 "use cache: private" + cacheLife stale). 다시 들어오면 로딩 없이 바로 뜬다.
// 기억한 화면이 뜨면 여기서 Server Action 으로 게시판 내용만 다시 받아 바꾼다. 그래서 다른 사람이 쓴 글과 마감 상태도 곧 반영된다.
// router.refresh 는 평소에 쓰지 않는다. 브라우저가 기억한 화면까지 지워 다음 방문에 다시 기다리게 한다(2026-11-14 실측).
// 글을 쓰거나 고친 뒤에도 기억을 지우지 않는다. 목록으로 돌아오면 기억한 화면이 바로 뜨고 곧 새 글이 든 내용으로 바뀐다.
// - stamp: 서버가 이 화면을 만든 시각. 이미 본 stamp 가 다시 보이면 기억한 화면이라 새로 받는다(처음 들어올 때는 받지 않는다).
// - latest: 쪽마다 마지막으로 받은 내용. 기억한 화면이 다시 그려질 때 5분 전 내용 대신 이것부터 보인다.
const seenStamps = new Set<string>();
const latest = new Map<string, IntakeBoardData>();

function FreshIntakeBoard({
  page,
  stamp,
  initial,
  noticeAuthor,
  copy,
  heading,
  statusBox,
  steps,
}: {
  page: number;
  stamp: number;
  initial: IntakeBoardData;
  noticeAuthor: string;
  copy: Pick<IntakeCopy, "nextOpenAt" | "closedNotice">;
  /** 제목·소개 문장 */
  heading: ReactNode;
  /** 마감일 때만 제목 옆(모바일은 아래)에 붙는 접수 상태 상자 */
  statusBox: ReactNode;
  /** 안내 4단계 */
  steps: ReactNode;
}) {
  const router = useRouter();
  const key = `${page}:${stamp}`;
  const [board, setBoard] = useState(() => latest.get(key) ?? initial);

  useLayoutEffect(() => {
    if (!seenStamps.has(key)) {
      seenStamps.add(key);
      return;
    }
    let alive = true;
    reloadIntakeBoard(page)
      .then((next) => {
        latest.set(key, next);
        if (alive) setBoard(next);
      })
      // 내용만 받기에 실패하면 화면 전체를 다시 받는다(방금 쓴 글이 안 보이는 일이 없게). 이것도 실패하면 기억한 내용이 남는다
      .catch(() => {
        if (alive) router.refresh();
      });
    return () => {
      alive = false;
    };
  }, [key, page, router]);

  return (
    <>
      <div
        className={
          board.isOpen
            ? undefined
            : "grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end lg:gap-10"
        }
      >
        {heading}
        {!board.isOpen && statusBox}
      </div>

      <div className="mt-8">{steps}</div>

      <div className="mt-10">
        <IntakeBoard
          isOpen={board.isOpen}
          noticeAuthor={noticeAuthor}
          copy={copy}
          pinnedNotices={board.pinnedNotices}
          items={board.items}
          currentPage={board.currentPage}
          totalPages={board.totalPages}
        />
      </div>
    </>
  );
}

export { FreshIntakeBoard };
