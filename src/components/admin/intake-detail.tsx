import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { LinkButton } from "@/components/site/link-button"
import type { StaffMember } from "@/lib/content/types"
import { doctorLabel } from "@/lib/intake/doctor-label"
import type { AdminIntakeDetail as AdminIntakeDetailData } from "@/lib/intake/types"
import { formatKstDateTime } from "@/lib/kst"

// 1차 어드민 초진접수 상세(PRD 11-2, screen-flow 7-1). 읽기 전용, 기본은 마스킹 상태.
// 7-2 B안: 경로 없이 컴포넌트만 두고 Task 016 에서 Payload 커스텀 뷰에 넣는다.
// (payload) 레이아웃에는 globals.css 가 없어 Tailwind 클래스·디자인 토큰 적용 방법은 확인 필요 41번이다.
// "원문 보기"는 서버가 복호화해 그 응답에만 담고(캐시 금지), 화면을 열 때 열람 기록 한 줄을 남긴다(PRD 13-3).
// 둘 다 Task 016 이다. 전화번호를 눌러서 거는 tel: 링크는 원문 값이 있어야 해서 원문 보기와 함께 붙인다.
// 수정·상태 변경·삭제 버튼은 두지 않는다.
function AdminIntakeDetail({
  detail,
  doctors,
  listHref,
}: {
  detail: AdminIntakeDetailData
  doctors: readonly StaffMember[]
  /** 목록 주소. 관리자 주소는 확인 필요 3번 */
  listHref: string
}) {
  // 있음·없음, 예·아니오 같은 표시 글자는 원문이 없어 잠정이다
  const rows = [
    { label: "제목", value: detail.title },
    { label: "이름", value: detail.maskedName },
    { label: "주민등록번호 앞 7자리", value: detail.maskedResidentIdFront7 },
    { label: "전화번호", value: detail.maskedPhone },
    {
      label: "희망 의사",
      value: doctorLabel(doctors, detail.preferredDoctor),
    },
    { label: "기타 특이사항", value: detail.hasMemo ? "있음" : "없음" },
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
              <dd className="break-words text-foreground">{row.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6">
          <Button type="button">원문 보기</Button>
        </div>
      </SiteCard>
    </div>
  )
}

export { AdminIntakeDetail }
