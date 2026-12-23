// 의료진·상담진 편집 순수 함수(staff-edit.ts)
import { describe, expect, it } from "vitest"

import type { AdminCounselor, AdminDoctor } from "./content-types"
import {
  appendCareerLine,
  applyCreatedIds,
  careerTextRows,
  doctorCareerLines,
  counselorHeading,
  cycleDoctorDay,
  doctorHeading,
  dropBlankCareerLines,
  focusAfterCareerRemove,
  focusAfterPersonRemove,
  hasCareerLines,
  newCounselor,
  newDoctor,
  nextScheduleStatus,
  removeCareerLine,
  removePerson,
  renamePerson,
  replacePhoto,
  setCareerLine,
  setDoctorCareer,
  setDoctorSummary,
  splitCareerText,
  staffPhotoAlt,
  tidyDoctorCareers,
  toDoctorCareerTexts,
  toCounselorSaveInput,
  toDoctorSaveInput,
  nextRoomNumber,
  toEditableCounselors,
  toggleCareerOpen,
  toggleCounselingDay,
} from "./staff-edit"

const doctor = (id: number, photoMediaId: number | null): AdminDoctor => ({
  id,
  name: `원장${id}`,
  title: "원장",
  roomNumber: id,
  summary: `약력${id}`,
  photoMediaId,
  photo: { src: `/api/media/file/d${id}.jpg`, alt: `원장${id}` },
  days: [
    { day: "mon", label: "월", status: "open" },
    { day: "tue", label: "화", status: "morningOnly" },
    { day: "wed", label: "수", status: "closed" },
    { day: "thu", label: "목", status: "open" },
    { day: "fri", label: "금", status: "open" },
    { day: "sat", label: "토", status: "closed" },
  ],
  careers: { education: "", career: "", affiliation: "" },
})

const counselor = (id: number): AdminCounselor => ({
  id,
  name: `상담${id}`,
  title: "임상심리사",
  photoMediaId: id + 10,
  photo: { src: `/api/media/file/c${id}.jpg`, alt: `상담${id}` },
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

  it("설명 글은 지금 이름으로 '이름 직함 사진', 이름이 비면 '직함 사진'", () => {
    expect(staffPhotoAlt(" 임미정 ", "원장")).toBe("임미정 원장 사진")
    expect(staffPhotoAlt("", "임상심리사")).toBe("임상심리사 사진")
    expect(staffPhotoAlt("", "")).toBe("사진")
  })
})

describe("이름·추가·삭제", () => {
  it("줄 제목: 이름 + 직함(상담진은 선생님), 이름이 비면 '새 …'", () => {
    expect(doctorHeading(doctor(1, 4))).toBe("원장1 원장")
    expect(doctorHeading(newDoctor(-1, 2))).toBe("새 원장")
    expect(counselorHeading(counselor(1))).toBe("상담1 선생님")
    expect(counselorHeading(newCounselor(-1))).toBe("새 상담진")
  })

  it("이름은 고른 사람만 바뀐다", () => {
    const doctors = [doctor(1, 4), doctor(2, 5)]
    const next = renamePerson(doctors, 2, "새이름")
    expect(next[1].name).toBe("새이름")
    expect(next[0]).toBe(doctors[0])
  })

  it("새 원장 진료실은 가장 큰 번호 + 1(원장 수 제한 없음, 빈 번호는 다시 쓰지 않음)", () => {
    expect(nextRoomNumber([])).toBe(1)
    expect(nextRoomNumber([doctor(1, 4), doctor(2, 5), doctor(3, 6)])).toBe(4)
    expect(nextRoomNumber([doctor(1, 4), doctor(3, 5)])).toBe(4)
    expect(nextRoomNumber([doctor(1, 4), newDoctor(-1, 4)])).toBe(5)
  })

  it("새 원장은 진료 요일 모두 진료, 사진 없음", () => {
    const fresh = newDoctor(-1, 2)
    expect(fresh.roomNumber).toBe(2)
    expect(fresh.photoMediaId).toBeNull()
    expect(fresh.days.every(({ status }) => status === "open")).toBe(true)
  })

  it("× 뒤 포커스: 다음 사람 → 앞 사람 → 추가 버튼", () => {
    const list = [doctor(1, 4), doctor(2, 5)]
    expect(focusAfterPersonRemove(list, 1)).toEqual({ kind: "person", id: 2 })
    expect(focusAfterPersonRemove(list, 2)).toEqual({ kind: "person", id: 1 })
    expect(focusAfterPersonRemove([doctor(1, 4)], 1)).toEqual({ kind: "add" })
    expect(removePerson(list, 1).map(({ id }) => id)).toEqual([2])
  })

  it("저장 뒤 새 사람의 임시 id 를 만든 id 로 순서대로 바꾼다", () => {
    const list = [doctor(1, 4), newDoctor(-1, 2), newDoctor(-2, 3)]
    expect(applyCreatedIds(list, [7, 8]).map(({ id }) => id)).toEqual([1, 7, 8])
    expect(applyCreatedIds(list, [7, 8])[0]).toBe(list[0])
  })
})

describe("진료 요일", () => {
  it("진료 → 오전만 → 오후만 → 휴진 → 진료로 한 바퀴", () => {
    expect(nextScheduleStatus("open")).toBe("morningOnly")
    expect(nextScheduleStatus("morningOnly")).toBe("afternoonOnly")
    expect(nextScheduleStatus("afternoonOnly")).toBe("closed")
    expect(nextScheduleStatus("closed")).toBe("open")
  })

  it("고른 원장의 고른 요일만 바뀐다", () => {
    const doctors = [doctor(1, 4), doctor(2, 5)]
    const next = cycleDoctorDay(doctors, 1, "mon")
    expect(next[0].days[0].status).toBe("morningOnly")
    expect(next[0].days[1]).toBe(doctors[0].days[1])
    expect(next[1]).toBe(doctors[1])
  })

  it("새 원장은 id 없이 진료실·한 줄 약력을 함께 보낸다", () => {
    const fresh = { ...newDoctor(-1, 2), name: "새원장", summary: "약력" }
    expect(toDoctorSaveInput([fresh])[0]).toEqual({
      name: "새원장",
      roomNumber: 2,
      summary: "약력",
      photoMediaId: 0,
      weeklySchedule: fresh.days.map(({ day }) => ({ day, status: "open" })),
      careers: [],
    })
  })

  it("저장 값은 월~토 순서, 사진이 빈 원장은 0(서버가 거부)", () => {
    expect(toDoctorSaveInput([doctor(1, 4), doctor(2, null)])).toEqual([
      {
        id: 1,
        name: "원장1",
        summary: "약력1",
        photoMediaId: 4,
        careers: [],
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

describe("의료진 약력 세 칸", () => {
  it("DB 약력 줄 → 세 칸: 같은 구분끼리 줄바꿈으로 잇고 수상·논문은 뺀다", () => {
    expect(
      toDoctorCareerTexts([
        { category: "career", content: "경력1" },
        { category: "education", content: "학력1" },
        { category: "award", content: "수상" },
        { category: "career", content: "경력2" },
      ]),
    ).toEqual({ education: "학력1", career: "경력1\n경력2", affiliation: "" })
  })

  it("칸 글 → 줄: 앞뒤 공백을 지우고 빈 줄(공백만 있는 줄 포함)은 버린다", () => {
    expect(splitCareerText("  가 \n\n   \r\n나\n")).toEqual(["가", "나"])
    expect(splitCareerText("")).toEqual([])
  })

  it("세 칸 → 저장 줄: 학력·수련 → 경력 → 학회·자격·연수 순서", () => {
    expect(
      doctorCareerLines({
        affiliation: "학회",
        career: " 경력1 \n\n경력2",
        education: "학력",
      }),
    ).toEqual([
      { category: "education", content: "학력" },
      { category: "career", content: "경력1" },
      { category: "career", content: "경력2" },
      { category: "affiliation", content: "학회" },
    ])
  })

  it("저장 값에 한 줄 약력·약력 줄을 함께 보낸다(기존 원장도)", () => {
    const edited = setDoctorCareer(
      setDoctorSummary([doctor(1, 4)], 1, "고친 약력"),
      1,
      "education",
      "학력\n\n 수련 ",
    )
    expect(toDoctorSaveInput(edited)[0]).toMatchObject({
      id: 1,
      summary: "고친 약력",
      careers: [
        { category: "education", content: "학력" },
        { category: "education", content: "수련" },
      ],
    })
  })

  it("고른 원장의 고른 칸만 바뀐다", () => {
    const doctors = [doctor(1, 4), doctor(2, 5)]
    const next = setDoctorCareer(doctors, 2, "career", "경력")
    expect(next[0]).toBe(doctors[0])
    expect(next[1].careers).toEqual({
      education: "",
      career: "경력",
      affiliation: "",
    })
    expect(newDoctor(-1, 3).careers).toEqual({
      education: "",
      career: "",
      affiliation: "",
    })
  })

  it("저장 뒤 칸을 저장한 꼴로 맞춘다. 바뀔 것이 없으면 같은 객체", () => {
    const clean = doctor(1, 4)
    const messy = setDoctorCareer([doctor(2, 5)], 2, "career", " 가 \n\n나 ")[0]
    const [first, second] = tidyDoctorCareers([clean, messy])
    expect(first).toBe(clean)
    expect(second.careers.career).toBe("가\n나")
  })

  it("칸 처음 높이: 줄 수 + 1, 최소 3줄", () => {
    expect(careerTextRows("")).toBe(3)
    expect(careerTextRows("a\nb")).toBe(3)
    expect(careerTextRows("a\nb\nc\nd")).toBe(5)
  })
})

describe("상담진", () => {
  const start = () => toEditableCounselors([counselor(1), counselor(2)])

  it('약력은 내용 있는 줄이 하나라도 있어야 있다고 본다(없으면 "약력 추가" 버튼)', () => {
    const group = (contents: string[]) => ({
      category: "career" as const,
      label: "경력",
      lines: contents.map((content, index) => ({ key: `k${index}`, content })),
    })
    expect(hasCareerLines({ careerGroups: [] })).toBe(false)
    expect(hasCareerLines({ careerGroups: [group(["", "  "])] })).toBe(false)
    expect(hasCareerLines({ careerGroups: [group([]), group(["상담"])] })).toBe(
      true,
    )
  })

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
      name: "상담1",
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

  it("새 상담진은 id 없이 직함을 함께 보낸다", () => {
    const fresh = { ...newCounselor(-1), name: "새상담", title: "상담심리사" }
    expect(toCounselorSaveInput([fresh])[0]).toEqual({
      name: "새상담",
      title: "상담심리사",
      photoMediaId: 0,
      counselingDays: [],
      careers: [],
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
