import { SiteCard } from "@/components/site/card"
import { LinkButton } from "@/components/site/link-button"
import { StatusIndicator } from "@/components/site/status-indicator"
import { CopyValueButton } from "./copy-value-button"
import { IntakeReplyBox } from "./intake-reply"
import type { StaffMember } from "@/lib/content/types"
import { doctorLabel } from "@/lib/intake/doctor-label"
import type {
  AdminIntakeDetail as AdminIntakeDetailData,
  AdminIntakeRawContent,
} from "@/lib/intake/types"
import { formatKstDateTime } from "@/lib/kst"

// 1차 어드민 초진접수 상세(PRD 11-2, screen-flow 7-1). 읽기 전용, 기본은 마스킹 상태.
// Payload 커스텀 뷰(src/components/admin/views/intake-detail-view.tsx)가 그린다.
// (payload) 레이아웃에는 globals.css 가 없어 Tailwind 클래스·디자인 토큰 적용 방법은 확인 필요 41번이다.
// "원문 보기"는 서버가 복호화해 그 응답에만 담는다(raw, 캐시 금지). 전화번호는 원문일 때 눌러서 거는 tel: 링크다.
// 원문 보기는 접수 담당자가 바로 찾게 제목 아래 주 버튼으로 두고, 원문일 때는 이름·주민번호·전화번호 옆에 복사 버튼과
// 다시 가리는 링크를 둔다(사용자 결정 2026-11-06). 접수 글 내용의 수정·삭제 버튼은 두지 않는다.
// 2차: 처리 상태(답변대기·답변완료)를 보이고, 아래 병원 답변 상자에서 답하면 답변완료가 된다(intake-reply.tsx, 사용자 결정 2026-11-14).
function AdminIntakeDetail({
  detail,
  doctors,
  listHref,
  raw,
  rawHref,
  maskedHref,
}: {
  detail: AdminIntakeDetailData
  doctors: readonly StaffMember[]
  /** 목록 주소. 관리자 주소는 확인 필요 3번 */
  listHref: string
  /** 원문 보기를 눌렀을 때만 서버가 복호화해 넘긴다 */
  raw?: AdminIntakeRawContent
  /** 원문 보기 주소 */
  rawHref?: string
  /** 원문에서 다시 가린 화면으로 가는 주소 */
  maskedHref?: string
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
      label: "이름",
      value: raw ? raw.name : detail.maskedName,
      copy: raw?.name,
    },
    {
      label: "주민등록번호 앞 7자리",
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
      <div>
        <LinkButton href={listHref} variant="outline">
          목록으로
        </LinkButton>
      </div>
      <h1 className="font-heading text-display-2 font-bold text-foreground">
        초진접수 상세
      </h1>
      {raw ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-body font-semibold text-brand-accent-text">
            원문을 보는 중입니다
          </p>
          {maskedHref ? (
            <LinkButton href={maskedHref} variant="outline">
              다시 가리기
            </LinkButton>
          ) : null}
        </div>
      ) : rawHref ? (
        <div className="flex flex-wrap items-center gap-3">
          <LinkButton href={rawHref}>원문 보기</LinkButton>
          <p className="text-label text-muted-foreground">
            이름·주민등록번호·전화번호 전체가 보입니다. 열람 기록이 남습니다.
          </p>
        </div>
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
      <IntakeReplyBox publicId={detail.publicId} reply={detail.reply} />
    </div>
  )
}

export { AdminIntakeDetail }
