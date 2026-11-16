import Link from "next/link"

import { SiteCard } from "@/components/site/card"
import { LinkButton } from "@/components/site/link-button"
import { StatusIndicator } from "@/components/site/status-indicator"
import { CopyValueButton } from "./copy-value-button"
import { IntakeDeleteButton } from "./intake-delete"
import { IntakeReplyBox } from "./intake-reply"
import type { StaffMember } from "@/lib/content/types"
import { doctorLabel } from "@/lib/intake/doctor-label"
import type {
  AdminIntakeDetail as AdminIntakeDetailData,
  AdminIntakeRawContent,
  AdminIntakeRevision,
} from "@/lib/intake/types"
import { formatKstDateTime } from "@/lib/kst"

// 1차 어드민 초진접수 상세(PRD 11-2, screen-flow 7-1). 읽기 전용, 기본은 마스킹 상태.
// Payload 커스텀 뷰(src/components/admin/views/intake-detail-view.tsx)가 그린다.
// (payload) 레이아웃에는 globals.css 가 없어 Tailwind 클래스·디자인 토큰 적용 방법은 확인 필요 41번이다.
// "원문 보기"는 서버가 복호화해 그 응답에만 담는다(raw, 캐시 금지). 전화번호는 원문일 때 눌러서 거는 tel: 링크다.
// 원문 보기는 접수 담당자가 바로 찾게 제목 아래 주 버튼으로 두고, 원문일 때는 이름·주민번호·전화번호 옆에 복사 버튼과
// 다시 가리는 링크를 둔다(사용자 결정 2026-11-06). 접수 글 내용의 수정 버튼은 두지 않는다.
// 원장·관리자에게는 "목록으로" 옆에 글 삭제를 둔다(사용자 요청 2026-11-16, intake-delete.tsx).
// 같은 전화번호 글이 더 있으면 "중복" 줄에 건수와 모아 보기 링크를 둔다.
// 2차: 처리 상태(답변대기·답변완료)를 보이고, 아래 병원 답변 상자에서 답하면 답변완료가 된다(intake-reply.tsx, 사용자 결정 2026-11-14).
// 작성자가 고친 글은 "수정 이력 보기"로 수정마다 고치기 전 내용을 본다(PRD 17-2, 원문 보기처럼 열람 기록이 남는다).
function AdminIntakeDetail({
  detail,
  doctors,
  listHref,
  raw,
  rawHref,
  maskedHref,
  revisions,
  revisionsHref,
  canDelete = false,
}: {
  detail: AdminIntakeDetailData
  doctors: readonly StaffMember[]
  /** 목록 주소. 관리자 주소는 확인 필요 3번 */
  listHref: string
  /** 원문 보기를 눌렀을 때만 서버가 복호화해 넘긴다 */
  raw?: AdminIntakeRawContent
  /** 원문 보기 주소 */
  rawHref?: string
  /** 원문·수정 이력에서 다시 가린 화면으로 가는 주소 */
  maskedHref?: string
  /** 수정 이력 보기를 눌렀을 때만 서버가 복호화해 넘긴다(최근 수정이 위) */
  revisions?: readonly AdminIntakeRevision[]
  /** 수정 이력 보기 주소. 작성자가 고친 글에만 있다 */
  revisionsHref?: string
  /** 원장·관리자면 글 삭제를 보인다 */
  canDelete?: boolean
}) {
  // 있음·없음, 예·아니오 같은 표시 글자는 원문이 없어 잠정이다
  const rows = [
    {
      label: "처리 상태",
      value: (
        <StatusIndicator tone={detail.status === "answered" ? "open" : "break"}>
          {detail.status === "answered" ? "답변완료" : "답변대기"}
        </StatusIndicator>
      ),
    },
    { label: "제목", value: detail.title },
    {
      // 공개글은 본문(희망 의사·기타 특이 사항)과 병원 답변을 누구나 본다(사용자 결정 2026-11-16). 답변을 쓰기 전에 알 수 있게 둔다
      label: "공개 여부",
      value: detail.isSecret
        ? "비밀글(작성자와 병원만)"
        : "공개글(누구나 볼 수 있음)",
    },
    {
      label: "이름",
      value: raw ? raw.name : detail.maskedName,
      copy: raw?.name,
    },
    {
      // 2026-11-16 부터 생년월일 6자리만 받는다. 그 전 글은 주민등록번호 앞 7자리가 그대로 보인다
      label: "생년월일(주민번호 앞자리)",
      value: raw ? raw.residentIdFront7 : detail.maskedResidentIdFront7,
      copy: raw?.residentIdFront7,
    },
    {
      label: "전화번호",
      value: raw ? (
        <a
          href={`tel:${raw.phone.replace(/\D/g, "")}`}
          // 누르는 대상 44px(PRD 6-1). 옆의 복사 버튼이 이미 44px 라 줄 높이는 그대로다
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          {raw.phone}
        </a>
      ) : (
        detail.maskedPhone
      ),
      copy: raw?.phone,
    },
    {
      label: "희망 의사",
      value: doctorLabel(doctors, detail.preferredDoctor),
    },
    {
      label: "기타 특이사항",
      value: raw ? (raw.memo ?? "없음") : detail.hasMemo ? "있음" : "없음",
    },
    { label: "접수 일시", value: formatKstDateTime(detail.receivedAt) },
    { label: "동의 여부", value: detail.consentAgreed ? "동의" : "미동의" },
    { label: "동의 일시", value: formatKstDateTime(detail.consentAt) },
    { label: "동의 문구 버전", value: String(detail.consentVersion) },
    {
      label: "중복",
      value:
        detail.samePhoneCount > 1 ? (
          <>
            같은 전화번호 글 {detail.samePhoneCount}건
            <Link
              href={`${listHref}?dup=${detail.publicId}`}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              모아 보기
            </Link>
          </>
        ) : (
          "없음"
        ),
    },
    {
      label: "작성자 수정 여부",
      value: detail.isEditedByAuthor ? "수정함" : "수정 안 함",
    },
    {
      label: "마지막 수정 일시",
      value: detail.editedAt ? formatKstDateTime(detail.editedAt) : "—",
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <LinkButton href={listHref} variant="outline">
          목록으로
        </LinkButton>
        {canDelete ? <IntakeDeleteButton publicId={detail.publicId} /> : null}
      </div>
      <h1 className="font-heading text-display-2 font-bold text-foreground">
        초진접수 상세
      </h1>
      {raw || revisions ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-body font-semibold text-brand-accent-text">
            {raw ? "원문을 보는 중입니다" : "수정 이력을 보는 중입니다"}
          </p>
          {maskedHref ? (
            <LinkButton href={maskedHref} variant="outline">
              {raw ? "다시 가리기" : "이력 닫기"}
            </LinkButton>
          ) : null}
        </div>
      ) : rawHref ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* 열면 복호화와 열람 기록이 일어나므로 미리 받아 두지 않는다(기록이 실제 열람과 어긋나지 않게) */}
            <LinkButton href={rawHref} prefetch={false}>
              원문 보기
            </LinkButton>
            <p className="text-label text-muted-foreground">
              이름·주민등록번호·전화번호 전체가 보입니다. 열람 기록이 남습니다.
            </p>
          </div>
          {revisionsHref ? (
            <div className="flex flex-wrap items-center gap-3">
              <LinkButton
                href={revisionsHref}
                variant="outline"
                prefetch={false}
              >
                수정 이력 보기
              </LinkButton>
              <p className="text-label text-muted-foreground">
                작성자가 고치기 전 내용이 보입니다. 열람 기록이 남습니다.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
      {revisions ? (
        <IntakeRevisionList revisions={revisions} doctors={doctors} />
      ) : null}
      <SiteCard>
        <dl className="text-body">
          {rows.map((row) => (
            <div
              key={row.label}
              className="grid gap-1 border-b border-border py-3 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-3"
            >
              <dt className="text-label text-muted-foreground md:text-body">
                {row.label}
              </dt>
              <dd className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 wrap-anywhere text-foreground">
                {row.value}
                {row.copy ? (
                  <CopyValueButton label={row.label} value={row.copy} />
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      </SiteCard>
      <IntakeReplyBox
        publicId={detail.publicId}
        reply={detail.reply}
        isSecret={detail.isSecret}
      />
    </div>
  )
}

// 수정 이력: 수정마다 고친 일시와 그 수정 전 내용. 최근 수정이 위다
function IntakeRevisionList({
  revisions,
  doctors,
}: {
  revisions: readonly AdminIntakeRevision[]
  doctors: readonly StaffMember[]
}) {
  return (
    <section
      aria-labelledby="intake-revisions-title"
      className="flex flex-col gap-3"
    >
      <h2
        id="intake-revisions-title"
        className="text-body-lg font-bold text-foreground"
      >
        작성자 수정 이력 {revisions.length}건
      </h2>
      {revisions.length === 0 ? (
        <p className="text-body text-muted-foreground">수정 이력이 없습니다.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {revisions.map((revision, index) => (
            <li key={`${revision.editedAt}-${index}`}>
              <SiteCard>
                <h3 className="text-body font-bold text-foreground">
                  {formatKstDateTime(revision.editedAt)}에 고치기 전 내용
                </h3>
                <dl className="mt-2 text-body">
                  {[
                    ["제목", revision.title],
                    ["이름", revision.name],
                    ["생년월일(주민번호 앞자리)", revision.residentIdFront7],
                    ["전화번호", revision.phone],
                    [
                      "희망 의사",
                      doctorLabel(doctors, revision.preferredDoctor),
                    ],
                    ["기타 특이사항", revision.memo ?? "없음"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="grid gap-1 border-b border-border py-3 last:border-b-0 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-3"
                    >
                      <dt className="text-label text-muted-foreground md:text-body">
                        {label}
                      </dt>
                      <dd className="min-w-0 wrap-anywhere text-foreground">
                        {value || "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </SiteCard>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export { AdminIntakeDetail }
