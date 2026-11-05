import Link from "next/link";
import { connection } from "next/server";

import { toKstDate } from "@/lib/kst";
import { getBlogPosts } from "@/lib/content/blog";
import { visibleNotices } from "@/lib/content/notices";
import { getClinicInfo, getNotices } from "@/lib/content/queries";

// 도담 소식(F016): 공지 + 블로그 새 글 3개. 달력·인스타그램 없음, 썸네일 없음(확인 필요 31번).
// 배치는 PRD F016·와이어프레임 HomeJFix: 왼쪽 제목·설명, 오른쪽 3단 목록(분류·제목·날짜). 모바일은 한 열.
// 날짜 표기는 공지사항 목록과 같은 "YYYY.MM.DD" 로 둔다(와이어프레임은 "YYYY-MM-DD").
// 일반 공지(게시일이 지난 것) + 블로그 새 글을 합쳐 최신순 3개다. 게시일 비교는 요청 시점이라
// 부르는 쪽이 <Suspense> 로 감싼다(PRD 13-4). 블로그를 못 읽으면 공지만, 둘 다 없으면 영역을 숨긴다.
export async function NewsSection() {
  await connection();
  const now = new Date();
  const [notices, clinicInfo] = await Promise.all([
    getNotices(),
    getClinicInfo(),
  ]);
  const posts = await getBlogPosts(clinicInfo.blogRssUrl);
  const newsItems = [
    ...visibleNotices(notices, now, "general").map((notice) => ({
      kind: "공지",
      title: notice.title,
      href: `/notices/${notice.id}`,
      publishedAt: notice.publishedAt,
      external: false,
    })),
    ...posts.map((post) => ({
      kind: "블로그",
      title: post.title,
      href: post.url,
      publishedAt: post.publishedAt,
      external: true,
    })),
  ]
    .toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3);
  if (newsItems.length === 0) return null;

  return (
    <section aria-labelledby="news-title">
      <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 side-bar-gutter py-10 md:px-6 md:py-16 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
        <div className="flex flex-col gap-2">
          <h2
            id="news-title"
            className="font-heading text-heading font-bold text-foreground md:text-display-2"
          >
            도담 소식
          </h2>
        </div>
        <ul className="grid md:grid-cols-3 md:gap-6">
          {newsItems.map((item) => {
            const content = (
              <>
                <span className="text-caption font-medium text-primary">
                  {item.kind}
                </span>
                <span className="text-body font-medium text-foreground transition-colors group-hover:text-main-hover">
                  {item.title}
                </span>
                <time
                  dateTime={toKstDate(item.publishedAt)}
                  className="text-caption text-muted-foreground"
                >
                  {toKstDate(item.publishedAt).replaceAll("-", ".")}
                </time>
              </>
            );
            const className =
              "group flex h-full min-h-11 flex-col gap-1 border-t border-input py-4 focus-visible:ring-2 focus-visible:ring-ring";
            return (
              <li key={item.href}>
                {item.external ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={className}
                  >
                    {content}
                  </a>
                ) : (
                  <Link href={item.href} className={className}>
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
