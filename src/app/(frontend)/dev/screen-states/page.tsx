import { Lock } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { Button } from "@/components/site/button";
import { SiteCard } from "@/components/site/card";
import { EmptyState } from "@/components/site/empty-state";
import { FloatingCard } from "@/components/site/floating-card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/site/accordion";
import { Checkbox } from "@/components/site/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/site/dialog";
import { FormField } from "@/components/site/form-field";
import { Input, Textarea } from "@/components/site/input";
import { LinkButton } from "@/components/site/link-button";
import { ListCell, ListRow, ListTable } from "@/components/site/list-table";
import { Pagination } from "@/components/site/pagination";
import { StatusIndicator } from "@/components/site/status-indicator";
import type { IntakeStatus } from "@/lib/intake/types";
import { toKstDate } from "@/lib/kst";
import { cn } from "@/lib/utils";
import {
  authorView,
  doctorOptions,
  intakeItems,
  lockedView,
  nextOpenLabel,
  notices,
  pinnedIntakeNotices,
} from "./_dummy";

// Task 005 상태 검토 페이지: 목록·상세·작성·마감 안내·빈 상태·오류 상태를 더미 데이터로 한 화면에 그린다.
// 개발 서버에서만 열린다. production 빌드에서는 404 라 배포 전 처리 항목이 늘지 않는다.
// 1차 어드민 화면은 컴포넌트 단위 검토로 정해(screen-flow 7-2 B안) 여기에 넣지 않는다.
const isProduction = process.env.NODE_ENV === "production";

// production 에서는 404 응답에 이 페이지 제목이 남지 않게 메타데이터도 비운다.
export const metadata: Metadata = isProduction
  ? {}
  : {
      title: "화면 상태 검토 — 도담",
      robots: { index: false, follow: false },
    };

const statusLabel: Record<IntakeStatus, string> = {
  waiting: "답변대기",
  answered: "답변완료",
};
// 와이어프레임: 답변대기 = brand-accent 점, 답변완료 = main 점. 확정 매핑은 확인 필요 20번
const statusTone = { waiting: "break", answered: "open" } as const;

function StateSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="mt-16 scroll-mt-20 border-t border-border pt-8"
    >
      <h2 id={id} className="font-heading text-display-2 text-foreground">
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function Page() {
  if (isProduction) notFound();

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 md:px-6"
    >
      <Breadcrumb items={[{ label: "화면 상태 검토" }]} />
      <h1 className="mt-2 font-heading text-display-2 text-foreground md:text-display-1">
        화면 상태 검토
      </h1>
      <p className="mt-3 text-muted-foreground">
        개발용 페이지입니다. 값은 모두 가짜 데이터입니다.
      </p>

      <StateSection id="state-list" title="목록 — 초진 접수 게시판">
        <SiteCard className="flex flex-col gap-1 md:max-w-md">
          <StatusIndicator tone="closed" className="font-bold">
            지금은 접수 마감
          </StatusIndicator>
          <span>다음 초진 접수 · {nextOpenLabel}부터</span>
        </SiteCard>
        <div className="mt-6">
          <ListTable
            caption="초진 접수 게시판 글 목록"
            columns={[
              { key: "status", header: "상태", className: "w-28" },
              { key: "title", header: "제목" },
              { key: "author", header: "작성자", className: "w-28" },
              { key: "date", header: "작성일", className: "w-32" },
            ]}
          >
            {pinnedIntakeNotices.map((notice) => (
              <ListRow key={notice.title} className="bg-secondary">
                <ListCell className="hidden md:table-cell">
                  <span className="rounded-sm border border-input bg-card px-2 text-caption font-medium">
                    공지
                  </span>
                </ListCell>
                <ListCell className="font-medium">
                  <a
                    href="#"
                    className="line-clamp-2 min-h-11 md:line-clamp-none md:inline-flex md:items-center"
                  >
                    <span className="md:hidden">[공지] </span>
                    {notice.title}
                  </a>
                </ListCell>
                <ListCell className="inline-block text-label text-muted-foreground md:text-body md:text-foreground">
                  {notice.author}
                </ListCell>
                <ListCell className="inline-block text-label text-muted-foreground md:text-body md:text-foreground">
                  {notice.date}
                </ListCell>
              </ListRow>
            ))}
            {intakeItems.map((item) => (
              <ListRow
                key={item.publicId}
                className="flex flex-wrap items-center gap-x-3 md:table-row"
              >
                <ListCell className="inline-block md:table-cell">
                  <StatusIndicator tone={statusTone[item.status]}>
                    {statusLabel[item.status]}
                  </StatusIndicator>
                </ListCell>
                <ListCell className="order-first w-full font-medium md:order-none md:w-auto md:font-normal">
                  <a
                    href="#"
                    className="inline-flex min-h-11 items-center gap-2 truncate"
                  >
                    {item.isSecret && (
                      <Lock
                        aria-label="비밀글"
                        className="size-4 shrink-0"
                        strokeWidth={1.5}
                      />
                    )}
                    {item.title}
                  </a>
                </ListCell>
                <ListCell className="inline-block text-label text-muted-foreground md:text-body md:text-foreground">
                  {item.maskedAuthor}
                </ListCell>
                <ListCell className="inline-block text-label text-muted-foreground md:text-body md:text-foreground">
                  {toKstDate(item.receivedAt)}
                </ListCell>
              </ListRow>
            ))}
          </ListTable>
        </div>
        <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <Pagination current={1} total={3} hrefFor={() => "#"} />
          <LinkButton href="#" className="min-h-13 md:min-w-36">
            글쓰기
          </LinkButton>
        </div>

        <h3 className="mt-10 font-heading text-heading text-foreground">
          목록 — 공지사항
        </h3>
        <p className="mt-2 text-muted-foreground">
          병원 운영·휴진 안내를 올립니다. 초진 접수 공지는 초진 접수 게시판 위에
          있습니다.
        </p>
        <div className="mt-4">
          <ListTable
            caption="공지사항 목록"
            columns={[
              { key: "no", header: "번호", className: "w-20" },
              { key: "title", header: "제목" },
              { key: "date", header: "작성일", className: "w-32" },
            ]}
          >
            {notices.map((notice) => (
              <ListRow
                key={`${notice.no}-${notice.title}-${notice.date}`}
                className={cn(
                  "flex flex-wrap items-center gap-x-3 md:table-row",
                  notice.no === "고정" && "bg-secondary",
                )}
              >
                <ListCell className="inline-block text-label md:table-cell md:text-body">
                  {notice.no}
                </ListCell>
                <ListCell className="order-first w-full md:order-none md:w-auto">
                  <a href="#" className="inline-flex min-h-11 items-center">
                    {notice.title}
                  </a>
                </ListCell>
                <ListCell className="inline-block text-label text-muted-foreground md:text-body">
                  {notice.date}
                </ListCell>
              </ListRow>
            ))}
          </ListTable>
        </div>
      </StateSection>

      <StateSection id="state-empty" title="빈 상태">
        <EmptyState>[0건 안내 문구 — 확인 필요]</EmptyState>
      </StateSection>

      <StateSection id="state-detail" title="상세 — 내 글 보기">
        <div className="grid gap-6 lg:grid-cols-2">
          <SiteCard>
            <p className="text-label text-muted-foreground">
              1단계 · 글 비밀번호 입력
            </p>
            <h3 className="mt-2 font-heading text-heading">비밀글입니다</h3>
            <p className="mt-1 text-label text-muted-foreground">
              {lockedView.title} · {statusLabel[lockedView.status]}
            </p>
            <p className="mt-3 text-muted-foreground">
              글을 쓸 때 정한 비밀번호를 입력하세요. 5번 틀리면 잠시 입력이
              막힙니다 [횟수 확인 필요].
            </p>
            <FormField id="view-password" label="글 비밀번호" className="mt-4">
              <Input id="view-password" type="password" />
            </FormField>
            <div className="mt-6 flex gap-2">
              <LinkButton href="#" variant="outline">
                목록
              </LinkButton>
              <Button>확인</Button>
            </div>
          </SiteCard>

          <SiteCard>
            <p className="text-label text-muted-foreground">
              2단계 · 내 글 보기
            </p>
            <h3 className="mt-2 font-heading text-heading">
              {authorView.title}
            </h3>
            <StatusIndicator
              tone={statusTone[authorView.status]}
              className="mt-1"
            >
              {statusLabel[authorView.status]} ·{" "}
              {toKstDate(authorView.receivedAt)}
            </StatusIndicator>
            <dl className="mt-4 grid grid-cols-[minmax(0,9rem)_1fr] gap-x-4 gap-y-2">
              <dt className="text-label text-muted-foreground">이름</dt>
              <dd>{authorView.name}</dd>
              <dt className="text-label text-muted-foreground">
                주민등록번호 앞 7자리
              </dt>
              <dd>{authorView.residentIdFront7}</dd>
              <dt className="text-label text-muted-foreground">전화번호</dt>
              <dd>{authorView.phone}</dd>
              <dt className="text-label text-muted-foreground">
                희망하는 의사 선생님
              </dt>
              <dd>상관없음</dd>
              <dt className="text-label text-muted-foreground">
                기타 특이 사항
              </dt>
              <dd>{authorView.memo}</dd>
            </dl>
            <p className="mt-4 text-label text-muted-foreground">
              고친 내용은 수정 이력으로 남고 병원에 표시됩니다. 접수가 마감돼도
              글은 지워지지 않고, 계속 보고 고칠 수 있습니다.
            </p>
            <div className="mt-6 flex gap-2">
              <LinkButton href="#" variant="outline">
                목록
              </LinkButton>
              <LinkButton href="#">수정하기</LinkButton>
            </div>
          </SiteCard>
        </div>
      </StateSection>

      <StateSection id="state-write" title="작성 — 글쓰기 (오류 상태 포함)">
        <SiteCard className="max-w-2xl">
          <p className="rounded-md bg-secondary p-4 text-label text-secondary-foreground">
            제목에는 개인정보를 쓰지 마세요 · 1명당 1건 · 고1 나이
            청소년(2009년생)부터 · 토요일(주말)은 초진 진료가 어렵습니다
          </p>
          <form
            className="mt-6 flex flex-col gap-6"
            aria-label="초진 접수 글쓰기"
          >
            <FormField
              id="title"
              label="제목"
              required
              error="[필수 항목 오류 문구 — 확인 필요]"
            >
              <Input
                id="title"
                aria-invalid
                aria-describedby="title-error"
                placeholder="예: 초진 신청합니다"
              />
            </FormField>
            <label className="flex min-h-11 items-center gap-3 text-label">
              <Checkbox checked disabled />
              비밀글 (기본으로 켜져 있고 끌 수 없음)
            </label>
            <FormField
              id="password"
              label="글 비밀번호"
              required
              hint="내 글을 다시 보거나 고칠 때 씁니다. 회원가입은 없습니다."
            >
              <Input
                id="password"
                type="password"
                aria-describedby="password-hint"
                placeholder="숫자 4자리 이상 [규칙 확인 필요]"
              />
            </FormField>
            <FormField id="name" label="이름" required>
              <Input id="name" placeholder="이름" />
            </FormField>
            <FormField
              id="rrn"
              label="주민등록번호 앞 7자리"
              required
              error="[형식 오류 문구 — 확인 필요]"
            >
              <Input
                id="rrn"
                aria-invalid
                aria-describedby="rrn-error"
                placeholder="예: 900101-1"
              />
            </FormField>
            <FormField id="phone" label="전화번호" required>
              <Input id="phone" type="tel" placeholder="010-0000-0000" />
            </FormField>
            <fieldset className="flex flex-col gap-1">
              <legend className="text-label font-medium">
                희망하는 의사 선생님{" "}
                <span className="text-muted-foreground">선택</span>
              </legend>
              {doctorOptions.map((option) => (
                <label
                  key={option}
                  className="flex min-h-11 items-center gap-3"
                >
                  <input type="radio" name="doctor" className="size-5" />
                  {option}
                </label>
              ))}
            </fieldset>
            <FormField id="memo" label="기타 특이 사항">
              <Textarea
                id="memo"
                rows={4}
                placeholder="예: 타원 전원 / 종합심리검사, ADHD 검사 희망 / 인지행동치료 / TMS 치료 등"
              />
            </FormField>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex min-h-11 items-center gap-3">
                <Checkbox />
                개인정보 수집·이용에 동의합니다
                <span className="text-brand-accent-text" aria-hidden>
                  *
                </span>
              </label>
              <a
                href="#"
                className="inline-flex min-h-11 items-center text-label underline underline-offset-4"
              >
                전문 보기
              </a>
            </div>
            <div className="flex gap-2">
              <LinkButton href="#" variant="outline">
                취소
              </LinkButton>
              <Button type="button">신청 글 올리기</Button>
            </div>
          </form>
        </SiteCard>
      </StateSection>

      <StateSection id="state-interaction" title="접힘/펼침 · 열고 닫는 안내창">
        <h3 className="font-heading text-heading text-foreground">
          접힘/펼침 (자주 묻는 질문 틀)
        </h3>
        <Accordion defaultValue={["q1"]} className="mt-4 max-w-2xl">
          <AccordionItem value="q1">
            <AccordionTrigger>
              [질문 1 — Task 007 에서 원문으로 채움]
            </AccordionTrigger>
            <AccordionContent>[답 — 병원 공지 원문 기반]</AccordionContent>
          </AccordionItem>
          <AccordionItem value="q2">
            <AccordionTrigger>[질문 2]</AccordionTrigger>
            <AccordionContent>[답]</AccordionContent>
          </AccordionItem>
        </Accordion>

        <h3 className="mt-10 font-heading text-heading text-foreground">
          열고 닫는 안내창 (포커스 이동·ESC 닫기)
        </h3>
        <Dialog>
          <DialogTrigger render={<Button className="mt-4" />}>
            글쓰기 (마감 중)
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>초진접수가 마감되었습니다</DialogTitle>
            <DialogDescription>
              다음 초진 접수는 <b>{nextOpenLabel}</b>부터입니다.
            </DialogDescription>
            <p className="mt-2 text-label text-muted-foreground">
              [마감 안내문 — 관리자 초진접수 설정에서 입력]
            </p>
            <div className="mt-6 flex justify-end">
              <DialogClose render={<Button />}>확인</DialogClose>
            </div>
          </DialogContent>
        </Dialog>
      </StateSection>

      <StateSection id="state-closed" title="마감 안내창">
        <div className="rounded-lg bg-secondary p-4 md:p-10">
          <FloatingCard
            title="초진접수가 마감되었습니다"
            titleId="closed-title"
            className="mx-auto"
            actions={<Button className="ml-auto">확인</Button>}
          >
            <p className="text-foreground">
              다음 초진 접수는 <b>{nextOpenLabel}</b>부터입니다.
            </p>
            <p className="mt-2 text-label">
              [마감 안내문 — 관리자 초진접수 설정에서 입력]
            </p>
          </FloatingCard>
        </div>
      </StateSection>
    </main>
  );
}
