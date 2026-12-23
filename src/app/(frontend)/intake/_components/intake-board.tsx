import { Lock } from "lucide-react";
import Link from "next/link";
import { Fragment, useId, type ReactNode } from "react";

import { EmptyState } from "@/components/site/empty-state";
import { ListCell, ListRow, ListTable } from "@/components/site/list-table";
import { Pagination } from "@/components/site/pagination";
import { StatusIndicator } from "@/components/site/status-indicator";
import { noticeShownAt } from "@/lib/content/notices";
import type { IntakeCopy, Notice } from "@/lib/content/types";
import type { PublicIntakeListItem } from "@/lib/intake/types";
import { toKstDate } from "@/lib/kst";
import { cn } from "@/lib/utils";
import { IntakeWriteButton } from "./intake-write-button";
import { intakeStatusLabel, intakeStatusTone } from "./status";

const columns = [
  { key: "status", header: "상태", className: "w-28" },
  { key: "title", header: "제목" },
  { key: "author", header: "작성자", className: "w-36" },
  { key: "date", header: "작성일", className: "w-32" },
] as const;

// 날짜는 공지 목록과 같은 절대 날짜(YYYY.MM.DD)다
function DateText({ value }: { value: Notice["publishedAt"] }) {
  const date = toKstDate(value);
  return <time dateTime={date}>{date.replaceAll("-", ".")}</time>;
}

// 말머리: 일반 공지는 "공지", 초진접수 공지는 "초진 접수"(게시판 위에 둘이 함께 보인다, 사용자 결정 2026-12-23)
// 둘이 한눈에 갈리게 일반 공지는 러스트(brand-accent-text, 대비 4.51), 초진접수 공지는 초록(primary) 테두리·글자로 둔다.
// 바탕은 둘 다 흰색(card)이다. 러스트를 바탕에 칠하면 글자 대비가 모자란다(사용자 승인 시안 2026-12-23)
function NoticeBadge({
  category,
  className,
}: {
  category: Notice["category"];
  className?: string;
}) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-sm border bg-card px-2 text-caption font-bold",
        category === "general"
          ? "border-brand-accent-text text-brand-accent-text"
          : "border-primary text-primary",
        className,
      )}
    >
      {category === "general" ? "공지" : "초진 접수"}
    </span>
  );
}

// 접수 게시판(PRD 11-1): 고정 공지(일반 공지 최근 3개 + 구분 "초진접수", lib/content/notices.ts boardPinnedNotices) → 글 목록 → 페이지 번호 + 글쓰기.
// PC 는 표(상태·제목·작성자·작성일), 모바일은 카드 두 줄(제목 / 상태·작성자·작성일).
// 마감 중에도 목록과 기존 글은 그대로 보이고 열 수 있다. 공지는 공지 화면으로 가고,
// 비밀글은 페이지를 옮기지 않고 비밀번호 팝업을 연다(onOpenItem, fresh-intake-board.tsx. 사용자 결정 2026-11-14).
// 공개글은 팝업 없이 그 줄 바로 아래로 내용이 펼쳐지고 다시 누르면 접힌다(expandedId·renderExpanded, 사용자 결정 2026-11-16).
// 0건 안내 문구는 확인 필요 30번 반영 문구다. 쪽 이동·0건 판단은 Task 014.
function IntakeBoard({
  isOpen,
  noticeAuthor,
  copy,
  pinnedNotices,
  items,
  currentPage,
  totalPages,
  onOpenItem,
  expandedId,
  renderExpanded,
}: {
  isOpen: boolean;
  // 고정 공지 작성자 칸(기관명). 부르는 쪽이 병원 기본정보에서 넘긴다
  noticeAuthor: string;
  copy: Pick<IntakeCopy, "nextOpenAt" | "closedNotice">;
  pinnedNotices: readonly Notice[];
  items: readonly PublicIntakeListItem[];
  currentPage: number;
  totalPages: number;
  /** 글 제목을 눌렀을 때. 없으면(검토 화면) 누르는 동작이 없다 */
  onOpenItem?: (item: PublicIntakeListItem, trigger: HTMLElement) => void;
  /** 지금 펼친 공개글 */
  expandedId?: string | null;
  /** 펼친 공개글 아래에 그릴 내용. id 는 제목 버튼의 aria-controls 와 같다 */
  renderExpanded?: (item: PublicIntakeListItem, id: string) => ReactNode;
}) {
  // 한 화면에 여러 상태를 그리는 검토 페이지에서도 id 가 겹치지 않게 한다
  const titleId = useId();

  return (
    <section aria-labelledby={titleId}>
      <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
        <h2
          id={titleId}
          className="font-heading text-heading font-bold text-foreground"
        >
          접수 게시판
        </h2>
        <p className="text-label text-muted-foreground">
          비밀글은 작성자와 병원만 볼 수 있어요
        </p>
      </div>

      {pinnedNotices.length > 0 || items.length > 0 ? (
        <div className="mt-4">
          <ListTable caption="초진 접수 게시판 글 목록" columns={columns}>
            {pinnedNotices.map((notice) => (
              // 스톤 블록 위라 글자는 text-foreground 만 쓴다(component-patterns 8.3)
              <ListRow
                key={notice.id}
                className="flex flex-wrap items-center gap-x-3 bg-secondary text-foreground md:table-row"
              >
                <ListCell className="hidden md:table-cell">
                  <NoticeBadge category={notice.category} />
                </ListCell>
                <ListCell className="w-full md:w-auto">
                  <Link
                    href={`/notices/${notice.id}`}
                    className="flex min-h-11 items-center gap-2 font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <NoticeBadge
                      category={notice.category}
                      className="md:hidden"
                    />
                    {notice.title}
                  </Link>
                </ListCell>
                <ListCell className="inline-block text-label md:table-cell md:text-body">
                  {noticeAuthor}
                </ListCell>
                <ListCell className="inline-block text-label md:table-cell md:text-body">
                  {/* 고친 공지는 마지막 수정일이 작성일이다(noticeShownAt) */}
                  <DateText value={noticeShownAt(notice)} />
                </ListCell>
              </ListRow>
            ))}
            {items.map((item) => {
              const expanded = !item.isSecret && expandedId === item.publicId;
              const panelId = `${titleId}-${item.publicId}`;
              return (
                <Fragment key={item.publicId}>
                  <ListRow className="flex flex-wrap items-center gap-x-3 md:table-row">
                    <ListCell className="inline-block md:table-cell">
                      <StatusIndicator tone={intakeStatusTone[item.status]}>
                        {intakeStatusLabel[item.status]}
                      </StatusIndicator>
                    </ListCell>
                    <ListCell className="order-first w-full md:order-none md:w-auto">
                      {/* 글마다의 주소는 없다. 비밀글은 누르면 비밀번호 팝업이 뜨고(사용자 결정 2026-11-14),
                      공개글은 그 줄 아래로 펼쳐진다(사용자 결정 2026-11-16) */}
                      <button
                        type="button"
                        aria-haspopup={item.isSecret ? "dialog" : undefined}
                        aria-expanded={item.isSecret ? undefined : expanded}
                        aria-controls={expanded ? panelId : undefined}
                        data-public-id={item.publicId}
                        onClick={
                          onOpenItem
                            ? (event) => onOpenItem(item, event.currentTarget)
                            : undefined
                        }
                        className="flex min-h-11 w-full cursor-pointer scroll-mt-24 items-center gap-2 text-left text-foreground transition-colors hover:text-main-hover focus-visible:ring-2 focus-visible:ring-ring active:text-main-hover"
                      >
                        {item.isSecret ? (
                          <>
                            <Lock
                              aria-hidden
                              className="size-4 shrink-0"
                              strokeWidth={1.5}
                            />
                            <span className="sr-only">비밀글</span>
                          </>
                        ) : null}
                        {/* 띄어쓰기 없는 긴 제목이 표·카드를 화면 밖으로 밀지 않게 폭 0 에서 시작해 남는 자리만 쓴다 */}
                        <span className="w-0 grow truncate">{item.title}</span>
                      </button>
                    </ListCell>
                    <ListCell className="inline-block text-label text-muted-foreground md:table-cell md:text-body md:text-foreground">
                      {item.maskedAuthor}
                    </ListCell>
                    <ListCell className="inline-block text-label text-muted-foreground md:table-cell md:text-body md:text-foreground">
                      <DateText value={item.receivedAt} />
                    </ListCell>
                  </ListRow>
                  {expanded && renderExpanded ? (
                    <tr className="block md:table-row">
                      <td
                        colSpan={4}
                        className="block px-1 md:table-cell md:px-3"
                      >
                        {renderExpanded(item, panelId)}
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </ListTable>
        </div>
      ) : null}

      {items.length === 0 ? (
        <EmptyState className="mt-4">
          아직 등록된 초진 신청 글이 없습니다.
        </EmptyState>
      ) : null}

      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        {items.length > 0 ? (
          <Pagination
            current={currentPage}
            total={totalPages}
            hrefFor={(page) => `/intake?page=${page}`}
          />
        ) : (
          <span aria-hidden />
        )}
        <IntakeWriteButton isOpen={isOpen} copy={copy} />
      </div>
    </section>
  );
}

export { IntakeBoard };
