import type { IntakeStatus } from "@/lib/intake/types";

// 접수 글 처리 상태의 글자와 색 점. 1차 공개 목록·글 보기에 상태 칸을 두는 것은 잠정이다(확인 필요 19번).
export const intakeStatusLabel: Record<IntakeStatus, string> = {
  waiting: "답변대기",
  answered: "답변완료",
};

// 와이어프레임 IntakeGFix: 답변대기 = brand-accent 점, 답변완료 = main 점. 확정 매핑은 확인 필요 20번
export const intakeStatusTone = {
  waiting: "break",
  answered: "open",
} as const satisfies Record<IntakeStatus, "open" | "break" | "closed">;
