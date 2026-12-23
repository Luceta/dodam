import type { CareerCategory, StaffCareer } from "@/lib/content/types";

// 원장 상세의 약력 카드 묶기(doctor-detail.tsx). 화면과 떼어 단위 테스트로 확인한다.

export const careerLabels: Record<CareerCategory, string> = {
  education: "학력·수련",
  career: "경력",
  affiliation: "학회·자격·연수",
  award: "수상·논문",
};

/**
 * 구분 순서(학력·수련 → 경력 → 학회·자격·연수 → 수상·논문)대로 묶고, 줄이 없는 구분은 뺀다.
 * 빈 배열이면 화면은 "약력" 구역을 제목까지 통째로 숨긴다(사용자 승인 2026-12-23)
 */
export function groupDoctorCareers(careers: readonly StaffCareer[]) {
  return (Object.keys(careerLabels) as CareerCategory[])
    .map((category) => ({
      category,
      items: careers.filter((career) => career.category === category),
    }))
    .filter((group) => group.items.length > 0);
}
