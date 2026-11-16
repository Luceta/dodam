"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";

import { FieldError } from "@/components/site/form-field";
import type { IntakeCopy, StaffMember } from "@/lib/content/types";
import type { IntakeBoardData } from "@/lib/intake/board";
import { VIEW_TOKEN_MINUTES } from "@/lib/intake/policy";
import type {
  AuthorIntakeView,
  PublicIntakeListItem,
} from "@/lib/intake/types";
import { reloadIntakeBoard } from "../actions";
import {
  IntakeDeleteDialog,
  IntakeEditPanel,
  IntakeUnlockDialog,
  type EditOutcome,
  type EditSession,
  type UnlockTarget,
} from "./intake-author-forms";
import { IntakeBoard } from "./intake-board";
import { IntakePublicPreview } from "./intake-public-preview";

// 초진 접수 게시판을 "기억한 화면 먼저, 뒤에서 새로 받기"로 보여 준다(사용자 결정 2026-11-14).
// 브라우저는 이 화면을 5분 동안 기억한다(page.tsx 의 "use cache: private" + cacheLife stale). 다시 들어오면 로딩 없이 바로 뜬다.
// 기억한 화면이 뜨면 여기서 Server Action 으로 게시판 내용만 다시 받아 바꾼다. 그래서 다른 사람이 쓴 글과 마감 상태도 곧 반영된다.
// router.refresh 는 평소에 쓰지 않는다. 브라우저가 기억한 화면까지 지워 다음 방문에 다시 기다리게 한다(2026-11-14 실측).
// 글을 쓰거나 고친 뒤에도 기억을 지우지 않는다. 목록으로 돌아오면 기억한 화면이 바로 뜨고 곧 새 글이 든 내용으로 바뀐다.
// - stamp: 서버가 이 화면을 만든 시각. 이미 본 stamp 가 다시 보이면 기억한 화면이라 새로 받는다(처음 들어올 때는 받지 않는다).
// - latest: 쪽마다 마지막으로 받은 내용. 기억한 화면이 다시 그려질 때 5분 전 내용 대신 이것부터 보인다.
//
// 내 글 수정(사용자 결정 2026-11-14): 글을 누르면 페이지를 옮기지 않고 비밀번호 팝업 → 맞으면 목록 자리에 수정 화면.
// 저장·취소하면 목록으로 돌아온다(저장했으면 목록 내용을 새로 받아 고친 제목이 보인다). 주소는 /intake 그대로다.
// 본문·권한값은 이 컴포넌트의 상태에만 있고, 화면을 떠나면 버린다:
// - 다른 화면으로 이동: Next 는 이 화면을 지우지 않고 Activity 로 숨겨 상태를 남긴다. 숨겨질 때 레이아웃 효과 정리에서
//   팝업·수정 화면을 닫는다(next 문서 preserving-ui-state.md). 뒤로 가기로 돌아오면 목록이다.
// - 브라우저가 페이지째 기억(bfcache): 떠나기 직전(pagehide) 목록으로 그려 두고, 되살아나면(pageshow) 한 번 더 닫는다.
// - 새로 고침·다른 탭: 처음부터 목록이다.
const seenStamps = new Set<string>();
const latest = new Map<string, IntakeBoardData>();

/** 목록 위 알림. 저장했음(publicId 는 돌아온 뒤 포커스를 줄 행) 또는 저장 권한이 끝남 */
type BoardMessage = {
  kind: "saved" | "deleted" | "expired" | "deleteExpired";
  publicId: string;
};

function FreshIntakeBoard({
  page,
  stamp,
  initial,
  noticeAuthor,
  copy,
  formCopy,
  doctors,
  clinicPhone,
  heading,
  statusBox,
  steps,
}: {
  page: number;
  stamp: number;
  initial: IntakeBoardData;
  noticeAuthor: string;
  copy: Pick<IntakeCopy, "nextOpenAt" | "closedNotice">;
  /** 수정 폼의 안내·동의 문구 */
  formCopy: Pick<IntakeCopy, "formNotice" | "consentText">;
  /** 수정 폼의 희망 의사 선택지 */
  doctors: readonly StaffMember[];
  /** 비밀번호 분실 안내의 병원 전화번호 */
  clinicPhone: string;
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

  const [dialogOpen, setDialogOpen] = useState(false);
  const [target, setTarget] = useState<UnlockTarget | null>(null);
  const [editing, setEditing] = useState<EditSession | null>(null);
  const [message, setMessage] = useState<BoardMessage | null>(null);
  const editHeadingId = useId();
  // 팝업을 닫은 뒤 포커스를 줄 곳. 비밀번호가 맞아 수정 화면이 열렸으면 그 제목, 아니면 누른 제목 버튼
  const unlockedRef = useRef(false);
  // 목록으로 돌아온 뒤 포커스를 줄 행(그 글의 제목 버튼)
  const focusRowRef = useRef<string | null>(null);
  // 글을 지우고 돌아오면 고치던 줄이 없으므로 "신청 글을 삭제했습니다" 안내로 포커스를 옮긴다(사용자 결정 2026-11-16)
  const focusDeletedRef = useRef(false);
  const deletedMessageRef = useRef<HTMLParagraphElement>(null);
  // 공개글은 목록에서 그 줄 아래로 펼친다(한 번에 한 글, 사용자 결정 2026-11-16)
  const [expandedId, setExpandedId] = useState<string | null>(null);
  // 공개글 [삭제]: 비밀번호가 맞으면 비밀번호 팝업이 다 닫힌 뒤 삭제 확인 창을 연다(두 창의 포커스 이동이 겹치지 않게)
  const [deleteSession, setDeleteSession] = useState<EditSession | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteOpenedAt, setDeleteOpenedAt] = useState(0);
  const pendingDeleteRef = useRef(false);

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

  // 숨겨지거나(Activity) 사라질 때 팝업·수정 화면의 본문 상태를 버린다
  useLayoutEffect(
    () => () => {
      setDialogOpen(false);
      setTarget(null);
      setEditing(null);
      setMessage(null);
    },
    [],
  );

  useEffect(() => {
    // 기억해 둔 페이지 스냅숏에 본문이 남지 않게 떠나기 전에 바로 그린다(이벤트 처리 중이라 flushSync 를 쓸 수 있다)
    const closeNow = () =>
      flushSync(() => {
        setDialogOpen(false);
        setTarget(null);
        setEditing(null);
      });
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) closeNow();
    };
    window.addEventListener("pagehide", closeNow);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("pagehide", closeNow);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);

  // 목록으로 돌아오면 고치던 글의 제목 버튼으로 포커스를 돌린다(그 자리로 스크롤도 된다)
  useEffect(() => {
    if (editing || !focusRowRef.current) return;
    const publicId = focusRowRef.current;
    focusRowRef.current = null;
    document
      .querySelector<HTMLElement>(`button[data-public-id="${publicId}"]`)
      ?.focus();
  }, [editing]);

  useEffect(() => {
    if (editing || !focusDeletedRef.current || message?.kind !== "deleted")
      return;
    focusDeletedRef.current = false;
    deletedMessageRef.current?.focus();
  }, [editing, message]);

  // 목록의 글 제목: 비밀글은 비밀번호 팝업, 공개글은 펼치기·접기
  function openItem(item: PublicIntakeListItem, trigger: HTMLElement) {
    setMessage(null);
    if (!item.isSecret) {
      setExpandedId((current) =>
        current === item.publicId ? null : item.publicId,
      );
      return;
    }
    openUnlock(item, trigger, "edit");
  }

  // 비밀번호 팝업 열기. 공개글은 펼친 칸의 [수정]·[삭제]에서 온다
  function openUnlock(
    item: PublicIntakeListItem,
    trigger: HTMLElement,
    purpose: "edit" | "delete",
  ) {
    unlockedRef.current = false;
    pendingDeleteRef.current = false;
    setMessage(null);
    setTarget({ item, trigger, purpose });
    setDialogOpen(true);
  }

  function handleUnlocked(view: AuthorIntakeView, editGrant: string) {
    if (target?.purpose === "delete") {
      pendingDeleteRef.current = true;
      setDeleteSession({ view, editGrant });
      setDialogOpen(false);
      return;
    }
    unlockedRef.current = true;
    setEditing({ view, editGrant });
    setDialogOpen(false);
  }

  // 공개글 [삭제] → 확인 창의 결과
  function handleDeleteOutcome(outcome: EditOutcome) {
    const publicId = deleteSession?.view.publicId ?? "";
    setDeleteOpen(false);
    if (outcome.kind === "deleted") {
      focusDeletedRef.current = true;
      setExpandedId(null);
      setTarget(null);
      setMessage({ kind: "deleted", publicId });
      reloadIntakeBoard(page)
        .then((next) => {
          latest.set(key, next);
          setBoard(next);
        })
        .catch(() => router.refresh());
      return;
    }
    if (outcome.kind === "deleteExpired")
      setMessage({ kind: "deleteExpired", publicId });
  }

  function handleOutcome(outcome: EditOutcome) {
    if (!editing) return;
    if (outcome.kind === "conflict") {
      setEditing({ ...editing, view: outcome.view, conflict: true });
      document.getElementById(editHeadingId)?.focus();
      return;
    }
    const publicId = editing.view.publicId;
    if (outcome.kind === "deleted") focusDeletedRef.current = true;
    else focusRowRef.current = publicId;
    setEditing(null);
    setTarget(null);
    if (outcome.kind === "cancelled") return;
    setMessage({ kind: outcome.kind, publicId });
    // 고친 제목이 목록에 보이게(지웠으면 목록에서 빠지게) 게시판 내용을 새로 받는다(목록의 캐시 방식은 그대로)
    if (outcome.kind === "saved" || outcome.kind === "deleted") {
      reloadIntakeBoard(page)
        .then((next) => {
          latest.set(key, next);
          setBoard(next);
        })
        .catch(() => router.refresh());
    }
  }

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

      {/* 저장·만료 알림. 화면 낭독기가 읽도록 늘 있는 알림 영역에 넣는다 */}
      <div aria-live="polite">
        {message?.kind === "saved" ? (
          <p
            role="status"
            className="mt-6 rounded-md bg-secondary p-4 text-label text-foreground"
          >
            고친 내용을 저장했습니다.
          </p>
        ) : message?.kind === "deleted" ? (
          <p
            ref={deletedMessageRef}
            role="status"
            tabIndex={-1}
            className="mt-6 scroll-mt-24 rounded-md bg-secondary p-4 text-label text-foreground outline-none"
          >
            신청 글을 삭제했습니다.
          </p>
        ) : message?.kind === "expired" ? (
          <div className="mt-6">
            <FieldError>
              비밀번호를 확인한 지 {VIEW_TOKEN_MINUTES}분이 지나 저장하지
              못했습니다. 글을 다시 눌러 비밀번호를 입력한 뒤 고쳐 주세요.
            </FieldError>
          </div>
        ) : message?.kind === "deleteExpired" ? (
          <div className="mt-6">
            <FieldError>
              비밀번호를 확인한 지 {VIEW_TOKEN_MINUTES}분이 지나 삭제하지
              못했습니다. 글을 다시 눌러 비밀번호를 입력해 주세요.
            </FieldError>
          </div>
        ) : null}
      </div>

      <div className="mt-10">
        {editing ? (
          <IntakeEditPanel
            session={editing}
            intakeOpen={board.isOpen}
            copy={{ ...copy, ...formCopy }}
            doctors={doctors}
            headingId={editHeadingId}
            onOutcome={handleOutcome}
          />
        ) : (
          <IntakeBoard
            isOpen={board.isOpen}
            noticeAuthor={noticeAuthor}
            copy={copy}
            pinnedNotices={board.pinnedNotices}
            items={board.items}
            currentPage={board.currentPage}
            totalPages={board.totalPages}
            onOpenItem={openItem}
            expandedId={expandedId}
            renderExpanded={(item, id) => (
              <IntakePublicPreview
                id={id}
                item={item}
                doctors={doctors}
                onEdit={(trigger) => openUnlock(item, trigger, "edit")}
                onDelete={(trigger) => openUnlock(item, trigger, "delete")}
              />
            )}
          />
        )}
      </div>

      <IntakeUnlockDialog
        open={dialogOpen}
        target={target}
        clinicPhone={clinicPhone}
        onOpenChange={setDialogOpen}
        // 팝업이 닫히며 스크롤 잠금을 풀고 포커스를 돌려준 뒤, 펼친 수정 화면의 처음이 머리말 아래에 보이게 맞춘다
        onClosed={() => {
          if (unlockedRef.current) {
            document
              .getElementById(editHeadingId)
              ?.scrollIntoView({ block: "start" });
          }
          if (pendingDeleteRef.current) {
            pendingDeleteRef.current = false;
            setDeleteOpenedAt(Date.now());
            setDeleteOpen(true);
          }
        }}
        onUnlocked={handleUnlocked}
        finalFocus={() =>
          unlockedRef.current
            ? document.getElementById(editHeadingId)
            : (target?.trigger ?? null)
        }
      />

      {deleteSession ? (
        <IntakeDeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          publicId={deleteSession.view.publicId}
          editGrant={deleteSession.editGrant}
          intakeOpen={board.isOpen}
          nextOpenAt={copy.nextOpenAt}
          openedAt={deleteOpenedAt}
          onOutcome={handleDeleteOutcome}
          finalFocus={() => target?.trigger ?? null}
        />
      ) : null}
    </>
  );
}

export { FreshIntakeBoard };
