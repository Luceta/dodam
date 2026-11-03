import type { Metadata } from "next";
import Link from "next/link";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { EmptyState } from "@/components/site/empty-state";
import { ListCell, ListRow, ListTable } from "@/components/site/list-table";
import { Pagination } from "@/components/site/pagination";
import { toKstDate } from "@/lib/kst";
import { notices } from "@/lib/dummy/notices";

export const metadata: Metadata = { title: "공지사항" };

const PAGE_SIZE = 10;
const columns = [
  { key: "no", header: "번호", className: "w-20" },
  { key: "title", header: "제목" },
  { key: "date", header: "작성일", className: "w-32" },
] as const;

// 공지 목록(F012). 구분 "일반"만 보인다. "초진접수" 공지는 초진 접수 게시판 위에 있다(PRD 11-1).
// 고정 공지가 먼저, 나머지는 최신순이다. 날짜는 절대 날짜(YYYY.MM.DD)로 쓴다.
// 페이지 번호·0건 안내는 정적 상태 하나(1쪽, 목록 있음)만 그리고, 쪽 이동과 0건 판단은 Task 011 이다.
export default function Page() {
  const generalNotices = notices.filter(
    (notice) => notice.category === "general",
  );
  const sorted = [...generalNotices].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return b.publishedAt.localeCompare(a.publishedAt);
  });
  const rows = sorted.slice(0, PAGE_SIZE);
  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const numberOf = (id: number) => generalNotices.length - id + 1;

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-6 md:py-10"
    >
      <Breadcrumb items={[{ label: "공지사항" }]} />
      <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground">
        공지사항
      </h1>
      <p className="mt-3 text-body text-muted-foreground">
        병원 운영·휴진 안내를 올립니다. 초진 접수 공지는 초진 접수 게시판 위에
        있습니다.
      </p>

      {rows.length === 0 ? (
        <div className="mt-8">
          <EmptyState>아직 올라온 공지가 없습니다.</EmptyState>
        </div>
      ) : (
        <>
          <div className="mt-8">
            <ListTable caption="공지사항 목록" columns={columns}>
              {rows.map((notice) => {
                const date = toKstDate(notice.publishedAt).replaceAll("-", ".");
                return (
                  <ListRow
                    key={notice.id}
                    className="flex flex-col md:table-row"
                  >
                    <ListCell className="hidden text-label text-muted-foreground md:table-cell">
                      {notice.isPinned ? "고정" : numberOf(notice.id)}
                    </ListCell>
                    <ListCell className="order-1 md:order-none">
                      <Link
                        href={`/notices/${notice.id}`}
                        className="flex min-h-11 items-center gap-2 text-body text-foreground transition-colors hover:text-main-hover active:text-main-hover focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {notice.isPinned ? (
                          <span className="shrink-0 rounded-sm bg-secondary px-2 text-caption font-medium text-secondary-foreground md:hidden">
                            고정
                          </span>
                        ) : null}
                        {notice.title}
                      </Link>
                    </ListCell>
                    <ListCell className="order-2 text-label text-muted-foreground md:order-none">
                      <time dateTime={toKstDate(notice.publishedAt)}>
                        {date}
                      </time>
                    </ListCell>
                  </ListRow>
                );
              })}
            </ListTable>
          </div>

          <div className="mt-8">
            <Pagination
              current={1}
              total={totalPages}
              hrefFor={(page) => `/notices?page=${page}`}
            />
          </div>
        </>
      )}
    </main>
  );
}
