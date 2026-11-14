import { SiteCard } from "@/components/site/card";
import { StatusIndicator } from "@/components/site/status-indicator";
import type { IsoDateTime } from "@/lib/content/types";
import { formatKstDateTime } from "@/lib/kst";

// 초진 접수 목록 위쪽 안내(PRD 11-1 초진 접수). 문구는 와이어프레임 IntakeGFix 원문이고, 그 근거는 PRD 7-7 공지 원문이다.
// 날짜는 화면에 직접 쓰지 않고 intake-copy 의 다음 접수 일시에서 만든다(PRD 7-7).

// 접수 상태 상자: 마감일 때만 보인다. 색 점 + 글자(색만으로 구분하지 않는다).
// 열림 상태는 상자 없이 글쓰기 버튼이 역할을 한다(사용자 결정 2026-11-03, 현재 도담 홈페이지와 같다).
// 다음 접수 일시가 없거나 지났으면(부르는 쪽이 next-open.ts 로 거른 값이 null) 그 줄을 숨긴다
function IntakeStatusBox({ nextOpenAt }: { nextOpenAt: IsoDateTime | null }) {
  return (
    <SiteCard className="flex flex-col gap-1 border-input p-4 md:p-4">
      <StatusIndicator tone="closed" className="font-bold">
        지금은 접수 마감
      </StatusIndicator>
      {nextOpenAt ? (
        <p className="text-body text-foreground">
          다음 초진 접수 · {formatKstDateTime(nextOpenAt)}부터
        </p>
      ) : null}
    </SiteCard>
  );
}

// "초진은 이렇게 진행돼요" 4단계. 카드 네 장 대신 테두리 상자 하나에 나눔선으로 단계를 잇는다.
// 모바일·태블릿은 위아래 목록(본문을 번호 오른쪽 줄에 맞춤) → 데스크톱은 네 칸(세로 나눔선)
const intakeSteps = [
  {
    title: "접수일 확인",
    body: "2개월마다 접수합니다. 접수 시작일은 미리 공지합니다.",
  },
  {
    title: "게시판에 신청 글 쓰기",
    body: "아래 글쓰기에서 신청 글을 남기고 글 비밀번호를 정합니다. 회원가입은 없습니다.",
  },
  {
    title: "병원에서 연락",
    body: "남겨 주신 순서대로 연락드려 예약을 잡습니다.",
  },
  {
    title: "첫 진료",
    body: "예약한 날 내원합니다.",
  },
] as const;

function IntakeSteps() {
  return (
    <section aria-labelledby="intake-steps-title">
      <h2
        id="intake-steps-title"
        className="text-body font-bold text-foreground"
      >
        초진은 이렇게 진행돼요
      </h2>
      <SiteCard className="mt-3 p-0 md:p-0">
        <ol className="divide-y divide-border lg:grid lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {intakeSteps.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-1 p-4 lg:p-5">
              <p className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-label font-bold text-primary-foreground"
                >
                  {index + 1}
                </span>
                <span className="sr-only">{index + 1}단계</span>
                <b className="text-body text-foreground">{step.title}</b>
              </p>
              {/* 번호(32px) + 간격(12px)만큼 들여 제목 글줄에 맞춘다. 네 칸에서는 칸이 좁아 들이지 않는다 */}
              <p className="pl-11 text-label text-muted-foreground lg:mt-1 lg:pl-0">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </SiteCard>
    </section>
  );
}

export { IntakeStatusBox, IntakeSteps };
