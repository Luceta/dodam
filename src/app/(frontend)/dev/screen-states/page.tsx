import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import {
  IntakeEditSummary,
  IntakeLockedView,
} from "@/app/(frontend)/intake/_components/intake-view";
import { IntakeBoard } from "@/app/(frontend)/intake/_components/intake-board";
import { IntakeForm } from "@/app/(frontend)/intake/_components/intake-form";
import { IntakeStatusBox } from "@/app/(frontend)/intake/_components/intake-guide";
import {
  authorView,
  editedAuthorView,
  intakeItems,
  lockedView,
} from "@/app/(frontend)/intake/_dummy";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/site/accordion";
import { Breadcrumb } from "@/components/site/breadcrumb";
import { EmptyState } from "@/components/site/empty-state";
import { ListCell, ListRow, ListTable } from "@/components/site/list-table";
import {
  getClinicInfo,
  getDoctors,
  getIntakeCopy,
  getNotices,
} from "@/lib/content/queries";
import { cn } from "@/lib/utils";
import { notices } from "./_dummy";

// Task 005 상태 검토 페이지: 목록·상세·작성·마감 안내·빈 상태·오류 상태를 더미 데이터로 한 화면에 그린다.
// 초진 접수 블록은 Task 008 화면과 같은 컴포넌트를 상태별 값으로 그린다(마크업을 두 벌 두지 않는다).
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

export default async function Page() {
  if (isProduction) notFound();

  // 병원 정보·원장·접수 문구·고정 공지는 공개 화면과 같은 조회 함수로 읽는다(Task 023-5). 접수 글·공지 목록은 더미다.
  // 고정 공지는 게시일 비교 없이 구분·고정만 본다(검토용이라 현재 시각에 따라 바뀌지 않게)
  const [clinicInfo, doctorMembers, intakeCopy, publishedNotices] =
    await Promise.all([
      getClinicInfo(),
      getDoctors(),
      getIntakeCopy(),
      getNotices(),
    ]);
  const pinnedIntakeNotices = publishedNotices.filter(
    (notice) => notice.category === "intake" && notice.isPinned,
  );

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

      {/* 초진 접수 목록은 /intake 와 같은 컴포넌트를 상태별 값으로 그린다(두 벌 마크업을 두지 않는다) */}
      <StateSection id="state-intake-open" title="목록 — 초진 접수 (열림)">
        <div>
          <IntakeBoard
            isOpen
            noticeAuthor={clinicInfo.clinicNames[0]}
            copy={intakeCopy}
            pinnedNotices={pinnedIntakeNotices}
            items={intakeItems}
            currentPage={1}
            totalPages={3}
          />
        </div>
      </StateSection>

      <StateSection
        id="state-intake-closed"
        title="목록 — 초진 접수 (마감 · 글쓰기를 누르면 마감 안내창)"
      >
        <IntakeStatusBox nextOpenAt={intakeCopy.nextOpenAt} />
        <div className="mt-6">
          <IntakeBoard
            isOpen={false}
            noticeAuthor={clinicInfo.clinicNames[0]}
            copy={intakeCopy}
            pinnedNotices={pinnedIntakeNotices}
            items={intakeItems}
            currentPage={1}
            totalPages={3}
          />
        </div>
      </StateSection>

      <StateSection id="state-intake-empty" title="목록 — 초진 접수 (글 0건)">
        <IntakeBoard
          isOpen
          noticeAuthor={clinicInfo.clinicNames[0]}
          copy={intakeCopy}
          pinnedNotices={pinnedIntakeNotices}
          items={[]}
          currentPage={1}
          totalPages={1}
        />
      </StateSection>

      <StateSection id="state-list" title="목록 — 공지사항">
        <p className="text-muted-foreground">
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
        <EmptyState>아직 올라온 공지가 없습니다.</EmptyState>
      </StateSection>

      {/* 글 비밀번호 확인은 목록 위 팝업, 내 글 수정은 목록 자리에서 연다(사용자 결정 2026-11-14).
          여기서는 팝업 안의 내용을 카드로 펼쳐 보이고, 오류·잠금 상태는 이 페이지에서만 본다 */}
      <StateSection
        id="state-detail"
        title="상세 — 글 비밀번호 팝업 내용(기본 · 오류 · 잠금)"
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <IntakeLockedView view={lockedView} clinicPhone={clinicInfo.phone} />
          <IntakeLockedView
            view={lockedView}
            clinicPhone={clinicInfo.phone}
            error="비밀번호가 맞지 않습니다. 확인하고 다시 입력해 주세요."
          />
          <IntakeLockedView
            view={lockedView}
            clinicPhone={clinicInfo.phone}
            lockedNotice="비밀번호를 여러 번 틀려 잠시 확인을 막았습니다. 15분 뒤에 다시 시도할 수 있습니다."
          />
        </div>
      </StateSection>

      <StateSection
        id="state-detail-open"
        title="상세 — 내 글 수정 머리(제목 · 상태 · 병원 답변)"
      >
        <div className="flex flex-col gap-6">
          <IntakeEditSummary view={authorView} headingId="state-edit-head-1" />
          <IntakeEditSummary
            view={editedAuthorView}
            headingId="state-edit-head-2"
          />
        </div>
      </StateSection>

      {/* 글쓰기는 /intake/new·/intake 의 내 글 수정과 같은 컴포넌트다. 오류 문구는 검토용 예시다 */}
      <StateSection id="state-write" title="작성 — 글쓰기 (새 글 · 오류 상태)">
        <IntakeForm
          mode="new"
          copy={intakeCopy}
          doctors={doctorMembers}
          errors={{
            title: "제목을 입력해 주세요.",
            residentIdFront7:
              "주민등록번호 앞 7자리를 900101-1 형식으로 입력해 주세요.",
            consent: "개인정보 수집·이용에 동의해 주세요.",
          }}
        />
      </StateSection>

      <StateSection id="state-write-edit" title="작성 — 글쓰기 (수정 모드)">
        <IntakeForm
          mode="edit"
          copy={intakeCopy}
          doctors={doctorMembers}
          values={authorView}
          cancelHref="/intake"
        />
      </StateSection>

      <StateSection
        id="state-write-closed"
        title="작성 — 글쓰기 (새 글 주소를 마감 중에 열었을 때)"
      >
        <IntakeForm mode="closed" copy={intakeCopy} doctors={doctorMembers} />
      </StateSection>

      <StateSection id="state-interaction" title="접힘/펼침">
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
      </StateSection>
    </main>
  );
}
