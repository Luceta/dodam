// 원장 상세 약력 카드 묶기(doctor-careers.ts)
import { describe, expect, it } from "vitest";

import { groupDoctorCareers } from "./doctor-careers";

describe("groupDoctorCareers", () => {
  it("구분 순서대로 묶고 줄이 없는 구분은 뺀다", () => {
    expect(
      groupDoctorCareers([
        { category: "affiliation", content: "학회" },
        { category: "education", content: "학력" },
        { category: "affiliation", content: "자격" },
      ]),
    ).toEqual([
      {
        category: "education",
        items: [{ category: "education", content: "학력" }],
      },
      {
        category: "affiliation",
        items: [
          { category: "affiliation", content: "학회" },
          { category: "affiliation", content: "자격" },
        ],
      },
    ]);
  });

  it("약력 줄이 하나도 없으면 빈 배열(약력 구역을 제목까지 숨긴다)", () => {
    expect(groupDoctorCareers([])).toEqual([]);
  });

  it("수상·논문만 있어도 그 카드는 보인다", () => {
    expect(
      groupDoctorCareers([{ category: "award", content: "수상" }]).map(
        (group) => group.category,
      ),
    ).toEqual(["award"]);
  });
});
