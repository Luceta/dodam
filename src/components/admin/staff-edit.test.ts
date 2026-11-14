// 의료진·상담진 편집 순수 함수(staff-edit.ts)
import { describe, expect, it } from "vitest"

import type { AdminCounselor, AdminDoctor } from "./content-types"
import {
  appendCareerLine,
  cycleDoctorDay,
  dropBlankCareerLines,
  focusAfterCareerRemove,
  nextScheduleStatus,
  photoAltFor,
  removeCareerLine,
  replacePhoto,
  setCareerLine,
  toCounselorSaveInput,
  toDoctorSaveInput,
  toEditableCounselors,
  toggleCareerOpen,
  toggleCounselingDay,
} from "./staff-edit"

const doctor = (id: number, photoMediaId: number | null): AdminDoctor => ({
  id,
  displayName: `원장${id} 원장`,
  photoMediaId,
  photo: { src: `/api/media/file/d${id}.jpg`, alt: `원장${id}` },
  defaultPhotoAlt: `원장${id} 원장`,
  days: [
    { day: "mon", label: "월", status: "open" },
    { day: "tue", label: "화", status: "morningOnly" },
    { day: "wed", label: "수", status: "closed" },
    { day: "thu", label: "목", status: "open" },
    { day: "fri", label: "금", status: "open" },
    { day: "sat", label: "토", status: "closed" },
  ],
})

const counselor = (id: number): AdminCounselor => ({
  id,
  displayName: `상담${id} 선생님`,
  photoMediaId: id + 10,
  photo: { src: `/api/media/file/c${id}.jpg`, alt: `상담${id}` },
  defaultPhotoAlt: `상담${id} 임상심리사`,
  days: [
    { day: "mon", label: "월", isOn: true },
    { day: "tue", label: "화", isOn: false },
    { day: "wed", label: "수", isOn: true },
    { day: "thu", label: "목", isOn: false },
    { day: "fri", label: "금", isOn: false },
    { day: "sat", label: "토", isOn: false },
  ],
  careerGroups: [
    // 같은 글자의 줄이 두 개 있는 경우(화면 키가 겹치면 안 된다)
    { category: "affiliation", label: "자격", lines: ["자격 A", "자격 A"] },
    { category: "career", label: "경력", lines: ["경력 B"] },
  ],
  isCareerOpen: id === 1,
})

describe("사진", () => {
  it("고른 사람만 media id·사진이 바뀐다", () => {
    const doctors = [doctor(1, 4), doctor(2, 5)]
    const next = replacePhoto(doctors, 2, {
      id: 99,
      image: { src: "/api/media/file/new.jpg", alt: "원장2" },
    })
    expect(next[1].photoMediaId).toBe(99)
    expect(next[1].photo.src).toBe("/api/media/file/new.jpg")
    expect(next[0]).toBe(doctors[0])
  })

  it("설명 글은 지금 사진 것 → 없으면 이름 + 직함", () => {
    expect(photoAltFor({ src: "/a.jpg", alt: "임미정 원장" }, "기본")).toBe(
      "임미정 원장",
    )
    expect(photoAltFor({ src: "", alt: "  " }, "임미정 원장")).toBe(
      "임미정 원장",
    )
  })
})

describe("진료 요일", () => {
  it("진료 → 오전만 → 휴진 → 진료로 한 바퀴", () => {
    expect(nextScheduleStatus("open")).toBe("morningOnly")
    expect(nextScheduleStatus("morningOnly")).toBe("closed")
    expect(nextScheduleStatus("closed")).toBe("open")
  })

  it("고른 원장의 고른 요일만 바뀐다", () => {
    const doctors = [doctor(1, 4), doctor(2, 5)]
    const next = cycleDoctorDay(doctors, 1, "mon")
    expect(next[0].days[0].status).toBe("morningOnly")
    expect(next[0].days[1]).toBe(doctors[0].days[1])
    expect(next[1]).toBe(doctors[1])
  })

  it("저장 값은 월~토 순서, 사진이 빈 원장은 0(서버가 거부)", () => {
    expect(toDoctorSaveInput([doctor(1, 4), doctor(2, null)])).toEqual([
      {
        id: 1,
        photoMediaId: 4,
        weeklySchedule: [
          { day: "mon", status: "open" },
          { day: "tue", status: "morningOnly" },
          { day: "wed", status: "closed" },
          { day: "thu", status: "open" },
          { day: "fri", status: "open" },
          { day: "sat", status: "closed" },
        ],
      },
      expect.objectContaining({ id: 2, photoMediaId: 0 }),
    ])
  })
})

describe("상담진", () => {
  const start = () => toEditableCounselors([counselor(1), counselor(2)])

  it("약력 줄마다 서로 다른 임시 키를 붙인다", () => {
    const [first] = start()
    const keys = first.careerGroups.flatMap((g) => g.lines.map((l) => l.key))
    expect(new Set(keys).size).toBe(keys.length)
    expect(first.careerGroups[0].lines.map((l) => l.content)).toEqual([
      "자격 A",
      "자격 A",
    ])
  })

  it("상담 요일 켜고 끄기, 약력 펼침·접힘은 그 분만", () => {
    const list = start()
    const toggled = toggleCounselingDay(list, 1, "tue")
    expect(toggled[0].days[1].isOn).toBe(true)
    expect(toggleCounselingDay(toggled, 1, "tue")[0].days[1].isOn).toBe(false)
    expect(toggled[1]).toBe(list[1])
    const opened = toggleCareerOpen(list, 2)
    expect(opened.map((c) => c.isCareerOpen)).toEqual([true, true])
    expect(toggleCareerOpen(opened, 1).map((c) => c.isCareerOpen)).toEqual([
      false,
      true,
    ])
  })

  it("같은 글자의 줄도 키로 따로 고치고 지운다", () => {
    const list = start()
    const [a1, a2] = list[0].careerGroups[0].lines
    const edited = setCareerLine(list, 1, "affiliation", a2.key, "자격 C")
    expect(edited[0].careerGroups[0].lines.map((l) => l.content)).toEqual([
      "자격 A",
      "자격 C",
    ])
    const removed = removeCareerLine(edited, 1, "affiliation", a1.key)
    expect(removed[0].careerGroups[0].lines).toEqual([
      { key: a2.key, content: "자격 C" },
    ])
    expect(removed[0].careerGroups[1]).toBe(list[0].careerGroups[1])
  })

  it("줄 추가는 구분 끝에 빈 줄", () => {
    const next = appendCareerLine(start(), 1, "career", "new")
    expect(next[0].careerGroups[1].lines.at(-1)).toEqual({
      key: "new",
      content: "",
    })
  })

  it("줄을 지운 뒤 포커스: 다음 줄 → 앞 줄 → 줄 추가", () => {
    const list = start()
    const [a1, a2] = list[0].careerGroups[0].lines
    const [b1] = list[0].careerGroups[1].lines
    expect(focusAfterCareerRemove(list, 1, "affiliation", a1.key)).toEqual({
      kind: "line",
      key: a2.key,
    })
    expect(focusAfterCareerRemove(list, 1, "affiliation", a2.key)).toEqual({
      kind: "line",
      key: a1.key,
    })
    expect(focusAfterCareerRemove(list, 1, "career", b1.key)).toEqual({
      kind: "add",
    })
    expect(focusAfterCareerRemove(list, 1, "career", "없음")).toBeNull()
  })

  it("저장 값: 켠 요일만, 약력은 자격 → 경력 순서", () => {
    const list = appendCareerLine(start(), 1, "affiliation", "blank")
    expect(toCounselorSaveInput(list)[0]).toEqual({
      id: 1,
      photoMediaId: 11,
      counselingDays: ["mon", "wed"],
      careers: [
        { category: "affiliation", content: "자격 A" },
        { category: "affiliation", content: "자격 A" },
        { category: "affiliation", content: "" },
        { category: "career", content: "경력 B" },
      ],
    })
  })

  it("저장 뒤 빈 줄은 화면에서도 뺀다(빈 줄이 없는 분은 같은 객체)", () => {
    const list = appendCareerLine(start(), 1, "career", "blank")
    const next = dropBlankCareerLines(
      setCareerLine(
        list,
        1,
        "affiliation",
        list[0].careerGroups[0].lines[0].key,
        "  ",
      ),
    )
    expect(next[0].careerGroups[0].lines.map((l) => l.content)).toEqual([
      "자격 A",
    ])
    expect(next[0].careerGroups[1].lines.map((l) => l.content)).toEqual([
      "경력 B",
    ])
    expect(next[1]).toBe(list[1])
  })
})
