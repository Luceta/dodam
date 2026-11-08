import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { EmptyState } from "@/components/site/empty-state";
import { ListCell, ListRow, ListTable } from "@/components/site/list-table";
import { Pagination } from "@/components/site/pagination";
import { toKstDate } from "@/lib/kst";
import { visibleNotices } from "@/lib/content/notices";
import { getNotices } from "@/lib/content/queries";
import { noticesDescription, pageMetadata } from "@/lib/metadata";

// 설명은 페이지 소개 문장이다
export const metadata: Metadata = pageMetadata({
  title: "공지사항",
  description: noticesDescription,
  path: "/notices",
});

const PAGE_SIZE = 10;
const columns = [
  { key: "no", header: "번호", className: "w-20" },
  { key: "title", header: "제목" },
  { key: "date", header: "작성일", className: "w-32" },
] as const;

// 공지 목록(F012). 구분 "일반"만 보인다. "초진접수" 공지는 초진 접수 게시판 위에 있다(PRD 11-1).
// 고정 공지가 먼저, 나머지는 최신순이다. 날짜는 절대 날짜(YYYY.MM.DD)로 쓴다.
// 게시일이 지난 공지만 보이므로 목록은 요청 시점에 거른다(Suspense 안, PRD 13-4). 쪽은 ?page= 로 고른다.
export default function Page({ searchParams }: PageProps<"/notices">) {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      <Breadcrumb items={[{ label: "공지사항" }]} />
      <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground">
        공지사항
      </h1>
      <p className="mt-3 text-body text-muted-foreground">
        병원 운영·휴진 안내를 올립니다. 초진 접수 공지는 초진 접수 게시판 위에
        있습니다.
      </p>
      <Suspense fallback={null}>
        <NoticeList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// ?page= 는 1 이상 마지막 쪽 이하의 정수만 받는다. 그 밖의 값은 가까운 쪽으로 맞춘다
function pageOf(value: string | string[] | undefined, total: number) {
  const page = Number(Array.isArray(value) ? value[0] : value);
  if (!Number.isInteger(page) || page < 1) return 1;
  return Math.min(page, total);
}

async function NoticeList({
  searchParams,
}: Pick<PageProps<"/notices">, "searchParams">) {
  await connection();
  const now = new Date();
  const [notices, { page }] = await Promise.all([getNotices(), searchParams]);
  const sorted = visibleNotices(notices, now, "general");
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = pageOf(page, totalPages);
  const rows = sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  // 번호는 고정 공지를 뺀 일반 공지의 오래된 순번이다
  const unpinned = sorted.filter((notice) => !notice.isPinned);
  const numberOf = (id: number) =>
    unpinned.length - unpinned.findIndex((notice) => notice.id === id);

  return (
    <>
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
              current={current}
              total={totalPages}
              hrefFor={(page) => `/notices?page=${page}`}
            />
          </div>
        </>
      )}
    </>
  );
}
