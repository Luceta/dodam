import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { LinkButton } from "@/components/site/link-button";
import { notFoundMetadata } from "@/components/site/not-found-content";
import {
  isNoticeVisible,
  noticeShownAt,
  visibleNotices,
} from "@/lib/content/notices";
import {
  getClinicInfo,
  getNoticeById,
  getNotices,
} from "@/lib/content/queries";
import { isValidNoticeId } from "@/lib/ids";
import { toKstDate } from "@/lib/kst";
import { excerpt, pageMetadata } from "@/lib/metadata";

// 공지 상세(F012). 이전 글은 같은 목록에서 바로 위(더 최신), 다음 글은 바로 아래(더 오래된) 공지다.
// 없는 id·형식이 틀린 id·게시 전(미래 게시일) 공지는 첫 요청부터 404 다. 게시일은 요청 시점에 비교해야 해서
// 이 페이지는 서버에서 렌더가 끝난 뒤 응답한다(instant = false). Suspense 안에서 notFound() 를 부르면
// 응답이 이미 200 으로 시작돼 상태 코드가 404 가 되지 않는다(next 문서 loading.md "Status codes").
// 문서 제목은 공지 제목이다(F015). 404 면 404 화면과 같은 제목이다.
export const instant = false;

async function findVisibleNotice(id: string) {
  if (!isValidNoticeId(id)) return undefined;
  await connection();
  const now = new Date();
  const notice = await getNoticeById(Number(id));
  if (!notice || !isNoticeVisible(notice, now)) return undefined;
  return { notice, now };
}

export async function generateMetadata({
  params,
}: PageProps<"/notices/[id]">): Promise<Metadata> {
  const found = await findVisibleNotice((await params).id);
  if (!found) return notFoundMetadata;
  const { notice } = found;
  // 설명은 본문 앞부분이다. 본문이 없는 공지(제목만)는 제목과 게시일을 쓴다.
  // 공지 목록 소개 문장을 쓰면 본문 없는 공지끼리, 그리고 목록과 설명이 같아진다(F015 페이지별 고유 설명)
  const date = toKstDate(noticeShownAt(notice)).replaceAll("-", ".");
  return pageMetadata({
    title: notice.title,
    description: notice.body.trim()
      ? excerpt(notice.body)
      : excerpt(`${notice.title} · ${date} 공지`),
    path: `/notices/${notice.id}`,
    openGraph: {
      type: "article",
      publishedTime: notice.publishedAt,
      ...(notice.editedAt ? { modifiedTime: notice.editedAt } : {}),
    },
  });
}

export default async function Page({ params }: PageProps<"/notices/[id]">) {
  const found = await findVisibleNotice((await params).id);
  if (!found) notFound();
  const { notice, now } = found;

  const [notices, clinicInfo] = await Promise.all([
    getNotices(),
    getClinicInfo(),
  ]);
  // 이전·다음 글은 같은 구분의 보이는 공지 안에서만 잇는다. 초진접수 공지(게시판 위 고정)가 일반 공지 사이에 끼지 않게 한다.
  const sorted = visibleNotices(notices, now, notice.category);
  const index = sorted.findIndex((item) => item.id === notice.id);
  const prev = sorted[index - 1];
  const next = sorted[index + 1];
  // 작성일: 고친 공지는 마지막 수정일(noticeShownAt)
  const date = toKstDate(noticeShownAt(notice));
  const category = notice.category;
  // 초진접수 공지는 초진 접수 게시판에서 들어오므로 위치 표시·목록 버튼도 그쪽으로 돌려보낸다.
  // 공지사항 목록 페이지는 없으므로 일반 공지는 홈으로 돌려보낸다
  const list =
    category === "intake"
      ? { label: "초진 접수", href: "/intake" }
      : { label: "홈", href: "/" };

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-3xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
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
          {/* 원문 줄바꿈을 그대로 보인다. 본문이 없는 공지(제목만)는 빈 칸이다 */}
          <p className="whitespace-pre-line break-words">{notice.body}</p>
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
