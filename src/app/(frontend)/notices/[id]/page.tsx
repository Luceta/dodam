import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { LinkButton } from "@/components/site/link-button";
import { PageSkeleton } from "@/components/site/page-skeleton";
import { clinicInfo } from "@/lib/dummy/clinic-info";
import { notices } from "@/lib/dummy/notices";
import { toKstDate } from "@/lib/kst";

// 공지 상세(F012). 화면은 더미 공지로 그린다. id·게시 상태·게시일 검사와 첫 요청부터의 404 는 Task 011 이 정한다.
// 이전 글은 목록에서 바로 위(더 최신), 다음 글은 바로 아래(더 오래된) 공지다. 기준은 Task 011 에서 확정한다.
// 문서 제목은 공지 제목이다(F015 페이지마다 고유한 제목). 없는 id 는 본문과 같이 첫 공지를 따른다(검증은 Task 011).
export async function generateMetadata({
  params,
}: PageProps<"/notices/[id]">): Promise<Metadata> {
  const { id } = await params;
  const notice = notices.find((item) => String(item.id) === id) ?? notices[0];
  return { title: notice.title };
}

export default function Page({ params }: PageProps<"/notices/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton title="공지 상세" />}>
      <NoticeDetail params={params} />
    </Suspense>
  );
}

async function NoticeDetail({
  params,
}: Pick<PageProps<"/notices/[id]">, "params">) {
  const { id } = await params;
  // 이전·다음 글은 같은 구분 안에서만 잇는다. 초진접수 공지(게시판 위 고정)가 일반 공지 사이에 끼지 않게 한다.
  const category =
    notices.find((item) => String(item.id) === id)?.category ?? "general";
  const sorted = [...notices]
    .filter((item) => item.category === category)
    .sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return b.publishedAt.localeCompare(a.publishedAt);
    });
  // 없는 id 를 404 로 보내는 검증은 Task 011 이 한다. 그전까지 화면 확인용으로 첫 공지를 그린다.
  const index = Math.max(
    sorted.findIndex((item) => String(item.id) === id),
    0,
  );

  const notice = sorted[index];
  const prev = sorted[index - 1];
  const next = sorted[index + 1];
  const date = toKstDate(notice.publishedAt);
  // 초진접수 공지는 초진 접수 게시판에서 들어오므로 위치 표시·목록 버튼도 그쪽으로 돌려보낸다
  const list =
    category === "intake"
      ? { label: "초진 접수", href: "/intake" }
      : { label: "공지사항", href: "/notices" };

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 md:px-6 md:py-10"
    >
      <Breadcrumb items={[list, { label: notice.title }]} />
      <article className="mt-4">
        <h1 className="font-heading text-display-2 font-bold text-foreground">
          {notice.title}
        </h1>
        <p className="mt-3 text-label text-muted-foreground">
          <time dateTime={date}>{date.replaceAll("-", ".")}</time>
          <span aria-hidden className="px-2">
            ·
          </span>
          {clinicInfo.clinicNames[0]}
        </p>
        <div className="mt-8 border-t border-border pt-8 text-body text-foreground">
          <p>{notice.body}</p>
        </div>
      </article>

      <nav aria-label="이전·다음 글" className="mt-12 border-y border-border">
        <ul className="divide-y divide-border">
          <li className="flex min-h-11 items-center gap-4 py-2">
            <span className="w-16 shrink-0 text-label font-medium text-muted-foreground">
              이전 글
            </span>
            {prev ? (
              <Link
                href={`/notices/${prev.id}`}
                className="inline-flex min-h-11 items-center text-body text-foreground transition-colors hover:text-main-hover active:text-main-hover"
              >
                {prev.title}
              </Link>
            ) : (
              <span className="text-body text-muted-foreground">
                이전 글이 없습니다
              </span>
            )}
          </li>
          <li className="flex min-h-11 items-center gap-4 py-2">
            <span className="w-16 shrink-0 text-label font-medium text-muted-foreground">
              다음 글
            </span>
            {next ? (
              <Link
                href={`/notices/${next.id}`}
                className="inline-flex min-h-11 items-center text-body text-foreground transition-colors hover:text-main-hover active:text-main-hover"
              >
                {next.title}
              </Link>
            ) : (
              <span className="text-body text-muted-foreground">
                다음 글이 없습니다
              </span>
            )}
          </li>
        </ul>
      </nav>

      <div className="mt-8">
        <LinkButton href={list.href} variant="outline">
          목록으로
        </LinkButton>
      </div>
    </main>
  );
}
