// 2차 콘텐츠 관리 저장의 입력 검증(content-input.ts, Task 024-1)
import { describe, expect, it, vi } from "vitest"

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))

import { parseClinicHours } from "./clinic-hours-input"

import {
  checkDoctorRooms,
  DOCTOR_CAREER_LINE_MAX,
  DOCTOR_CAREER_LINES_MAX,
  keptDoctorRooms,
  mergeCounselorCareers,
  mergeDoctorCareers,
  parseBannerItems,
  parseBookCovers,
  parseCounselors,
  parseDocIds,
  parseDoctors,
  checkFacilityZoneNames,
  parseFacilityZones,
  parseFaqItems,
  parseHomeHero,
  parseNewBooks,
  parseBookRemovals,
  planBookRemoval,
  parseProgramItems,
  planBannerSave,
  planFaqSave,
  planStaffSave,
} from "./content-input"

const week = (status = "open") =>
  ["mon", "tue", "wed", "thu", "fri", "sat"].map((day) => ({ day, status }))

describe("checkFacilityZoneNames", () => {
  it("다듬은 이름으로 필수·20자 상한·중복(뒤쪽에만)을 본다", () => {
    expect(
      checkFacilityZoneNames([
        " 진료실 ",
        "   ",
        "가".repeat(20),
        "가".repeat(21),
        "진료실",
      ]),
    ).toEqual([
      undefined,
      "시설 이름을 입력해 주세요.",
      undefined,
      "시설 이름은 20자까지 쓸 수 있습니다.",
      "같은 이름의 시설이 이미 있습니다.",
    ])
  })
})

describe("parseFacilityZones", () => {
  it("이름·캡션 공백을 지우고 시설·사진 순서를 지킨다. 0장 시설·빈 목록도 된다", () => {
    expect(
      parseFacilityZones([
        {
          name: " 진료실 ",
          photos: [
            { mediaId: 2, caption: " 진료실 " },
            { mediaId: 1, caption: "복도" },
          ],
        },
        { name: "놀이치료실", photos: [] },
      ]),
    ).toEqual({
      ok: true,
      value: [
        {
          name: "진료실",
          photos: [
            { mediaId: 2, caption: "진료실" },
            { mediaId: 1, caption: "복도" },
          ],
        },
        { name: "놀이치료실", photos: [] },
      ],
    })
    expect(parseFacilityZones([])).toEqual({ ok: true, value: [] })
  })

  it("캡션은 비워도 저장하고 앞뒤 공백을 다듬는다(사용자 승인 2026-12-23)", () => {
    expect(
      parseFacilityZones([
        {
          name: "진료실",
          photos: [
            { mediaId: 1, caption: "  " },
            { mediaId: 2, caption: "" },
            { mediaId: 3 },
            { mediaId: 4, caption: null },
            { mediaId: 5, caption: " 복도 " },
            { mediaId: 6, caption: "가".repeat(60) },
          ],
        },
      ]),
    ).toEqual({
      ok: true,
      value: [
        {
          name: "진료실",
          photos: [
            { mediaId: 1, caption: "" },
            { mediaId: 2, caption: "" },
            { mediaId: 3, caption: "" },
            { mediaId: 4, caption: "" },
            { mediaId: 5, caption: "복도" },
            { mediaId: 6, caption: "가".repeat(60) },
          ],
        },
      ],
    })
  })

  it.each([
    ["목록이 아님", { zones: [] }],
    ["시설이 객체가 아님", ["진료실"]],
    ["이름이 문자열이 아님", [{ name: 3, photos: [] }]],
    ["사진 목록이 없음", [{ name: "진료실" }]],
    [
      "media id 가 숫자가 아님",
      [{ name: "진료실", photos: [{ mediaId: "3", caption: "a" }] }],
    ],
    [
      "media id 가 0",
      [{ name: "진료실", photos: [{ mediaId: 0, caption: "a" }] }],
    ],
    [
      "캡션이 60자를 넘음",
      [{ name: "진료실", photos: [{ mediaId: 3, caption: "가".repeat(61) }] }],
    ],
  ])("거부: %s", (_name, input) => {
    expect(parseFacilityZones(input).ok).toBe(false)
  })

  it("몇 번째 시설·사진인지 알려 준다", () => {
    expect(
      parseFacilityZones([
        { name: "대기실", photos: [] },
        {
          name: "진료실",
          photos: [
            { mediaId: 1, caption: "a" },
            { mediaId: 2, caption: "가".repeat(61) },
          ],
        },
      ]),
    ).toEqual({
      ok: false,
      message: "2번째 시설의 2번째 사진: 캡션은 60자까지 쓸 수 있습니다.",
    })
    expect(
      parseFacilityZones([
        { name: "진료실", photos: [] },
        { name: " ", photos: [] },
      ]),
    ).toEqual({
      ok: false,
      message: "2번째 시설: 시설 이름을 입력해 주세요.",
    })
    expect(
      parseFacilityZones([
        { name: "진료실", photos: [] },
        { name: " 진료실", photos: [] },
      ]),
    ).toEqual({
      ok: false,
      message: "2번째 시설: 같은 이름의 시설이 이미 있습니다.",
    })
    expect(parseFacilityZones([{ name: "가".repeat(21), photos: [] }])).toEqual(
      {
        ok: false,
        message: "1번째 시설: 시설 이름은 20자까지 쓸 수 있습니다.",
      },
    )
  })
})

describe("parseDoctors", () => {
  const existing = (id: number, rest: Record<string, unknown> = {}) => ({
    id,
    name: ` 원장${id} `,
    summary: `약력${id}`,
    photoMediaId: 4,
    weeklySchedule: week(),
    careers: [],
    ...rest,
  })
  const fresh = (rest: Record<string, unknown> = {}) => ({
    name: "새원장",
    roomNumber: 2,
    summary: " 약력 ",
    photoMediaId: 9,
    weeklySchedule: week(),
    careers: [],
    ...rest,
  })

  it("요일을 월→토 순서로 맞추고 이름 공백을 지운다", () => {
    const shuffled = week().reverse()
    shuffled[0] = { day: "sat", status: "closed" }
    const result = parseDoctors([existing(1, { weeklySchedule: shuffled })])
    expect(
      result.ok && result.value[0].weeklySchedule.map((d) => d.day),
    ).toEqual(["mon", "tue", "wed", "thu", "fri", "sat"])
    expect(result.ok && result.value[0].weeklySchedule[5].status).toBe("closed")
    expect(result.ok && result.value[0].name).toBe("원장1")
  })

  it("오후만 진료하는 요일을 받는다", () => {
    const schedule = week()
    schedule[1] = { day: "tue", status: "afternoonOnly" }
    const result = parseDoctors([existing(1, { weeklySchedule: schedule })])
    expect(result.ok && result.value[0].weeklySchedule[1].status).toBe(
      "afternoonOnly",
    )
  })

  it("id 없는 줄은 새 원장: 진료실·한 줄 약력을 받는다", () => {
    const result = parseDoctors([existing(1), fresh()])
    expect(result.ok && result.value[1]).toEqual({
      name: "새원장",
      roomNumber: 2,
      summary: "약력",
      photoMediaId: 9,
      weeklySchedule: week().map(({ day }) => ({ day, status: "open" })),
      careers: [],
    })
    // 4번째 진료실도 받는다(원장 수 제한 없음)
    const fourth = parseDoctors([existing(1), fresh({ roomNumber: 4 })])
    expect(fourth.ok && fourth.value[1]).toMatchObject({ roomNumber: 4 })
    // 기존 원장은 진료실을 받지 않는다(보내도 무시)
    const kept = parseDoctors([existing(1, { roomNumber: 3, summary: "x" })])
    expect(kept.ok && kept.value[0]).not.toHaveProperty("roomNumber")
  })

  it("기존 원장도 한 줄 약력을 받고, 비우면 몇 번째 원장인지 알려 거부한다", () => {
    const kept = parseDoctors([existing(1, { summary: "  고친 약력 " })])
    expect(kept.ok && kept.value[0].summary).toBe("고친 약력")
    expect(parseDoctors([existing(1), existing(2, { summary: " " })])).toEqual({
      ok: false,
      message: "2번째 원장: 한 줄 약력을 입력해 주세요.",
    })
    expect(parseDoctors([existing(1, { summary: undefined })]).ok).toBe(false)
  })

  it("약력 줄은 앞뒤 공백을 지우고 빈 줄은 빼며, 학력·수련 → 경력 → 학회·자격·연수 순서로 모은다", () => {
    const result = parseDoctors([
      existing(1, {
        careers: [
          { category: "affiliation", content: " 학회 " },
          { category: "career", content: "   " },
          { category: "education", content: "학력" },
          { category: "career", content: "경력" },
        ],
      }),
    ])
    expect(result.ok && result.value[0].careers).toEqual([
      { category: "education", content: "학력" },
      { category: "career", content: "경력" },
      { category: "affiliation", content: "학회" },
    ])
  })

  it("약력 줄 글자 수·구분별 줄 수에 상한이 있다", () => {
    const line = (content: string) => ({ category: "career", content })
    const atLimit = parseDoctors([
      existing(1, {
        careers: Array.from({ length: DOCTOR_CAREER_LINES_MAX }, () =>
          line("가".repeat(DOCTOR_CAREER_LINE_MAX)),
        ),
      }),
    ])
    expect(atLimit.ok).toBe(true)
    expect(
      parseDoctors([
        existing(1, {
          careers: [line("가".repeat(DOCTOR_CAREER_LINE_MAX + 1))],
        }),
      ]),
    ).toEqual({
      ok: false,
      message: `1번째 원장: 경력 칸은 한 줄에 ${DOCTOR_CAREER_LINE_MAX}자까지 적을 수 있습니다.`,
    })
    expect(
      parseDoctors([
        existing(1, {
          careers: Array.from({ length: DOCTOR_CAREER_LINES_MAX + 1 }, () =>
            line("경력"),
          ),
        }),
      ]),
    ).toEqual({
      ok: false,
      message: `1번째 원장: 경력 칸은 ${DOCTOR_CAREER_LINES_MAX}줄까지 적을 수 있습니다.`,
    })
  })

  it.each([
    ["빈 목록(원장은 한 명 이상)", []],
    ["이름 없음", [existing(1, { name: "  " })]],
    ["사진 없음", [existing(1, { photoMediaId: null })]],
    ["새 원장 진료실 없음", [fresh({ roomNumber: undefined })]],
    ["새 원장 진료실 0", [fresh({ roomNumber: 0 })]],
    ["새 원장 진료실 소수", [fresh({ roomNumber: 1.5 })]],
    ["새 원장 진료실 문자열", [fresh({ roomNumber: "2" })]],
    ["새 원장 약력 없음", [fresh({ summary: " " })]],
    ["약력 목록 없음", [existing(1, { careers: undefined })]],
    [
      "수상·논문 줄(화면에 칸 없음)",
      [existing(1, { careers: [{ category: "award", content: "상" }] })],
    ],
    [
      "약력 줄이 문자열 아님",
      [existing(1, { careers: [{ category: "career", content: 3 }] })],
    ],
    ["id 꼴이 아님", [existing(-1)]],
    ["요일 빠짐", [existing(1, { weeklySchedule: week().slice(1) })]],
    [
      "일요일",
      [
        existing(1, {
          weeklySchedule: [...week().slice(1), { day: "sun", status: "open" }],
        }),
      ],
    ],
    [
      "같은 요일 두 번",
      [
        existing(1, {
          weeklySchedule: [...week(), { day: "mon", status: "closed" }],
        }),
      ],
    ],
    ["모르는 상태", [existing(1, { weeklySchedule: week("half") })]],
    ["같은 원장 두 번", [existing(1), existing(1, { photoMediaId: 5 })]],
  ])("거부: %s", (_name, input) => {
    expect(parseDoctors(input).ok).toBe(false)
  })
})

describe("checkDoctorRooms", () => {
  it("남는 원장과 새 원장의 진료실이 겹치면 거부", () => {
    expect(checkDoctorRooms([1, 3], [2])).toBeNull()
    expect(checkDoctorRooms([1, 2], [2])).toMatch("2진료실")
    expect(checkDoctorRooms([1], [3, 3])).toMatch("3진료실")
    expect(checkDoctorRooms([null, 1], [])).toBeNull()
  })
})

describe("planStaffSave", () => {
  it("새 줄은 만들기, 있는 id 는 고치기, 화면이 지운 id 는 지우기", () => {
    const plan = planStaffSave(
      [1, 2, 3],
      [{ id: 3, name: "c" }, { name: "new" }, { id: 1, name: "a" }],
      "원장",
      [2],
    )
    expect(plan).toEqual({
      ok: true,
      value: {
        creates: [{ name: "new" }],
        updates: [
          { id: 3, name: "c" },
          { id: 1, name: "a" },
        ],
        deletes: [2],
      },
    })
  })

  it("DB 에 없는 id(다른 구분이거나 이미 지워짐)가 있으면 거부", () => {
    const plan = planStaffSave([1], [{ id: 5, name: "x" }], "상담진", [])
    expect(plan.ok).toBe(false)
    expect(!plan.ok && plan.message).toMatch("1번째 상담진")
  })
})

describe("parseCounselors", () => {
  it("상담 요일은 중복을 합치고 월→토, 약력 빈 줄은 뺀다", () => {
    expect(
      parseCounselors([
        {
          id: 4,
          name: " 상담 ",
          photoMediaId: 7,
          counselingDays: ["fri", "mon", "fri"],
          careers: [
            { category: "career", content: " 경력 1 " },
            { category: "affiliation", content: "" },
            { category: "affiliation", content: "자격 1" },
          ],
        },
      ]),
    ).toEqual({
      ok: true,
      value: [
        {
          id: 4,
          name: "상담",
          photoMediaId: 7,
          counselingDays: ["mon", "fri"],
          careers: [
            { category: "career", content: "경력 1" },
            { category: "affiliation", content: "자격 1" },
          ],
        },
      ],
    })
  })

  it("상담 요일 0개도, 상담진 0명도 된다", () => {
    const result = parseCounselors([
      { id: 4, name: "상담", photoMediaId: 7, counselingDays: [], careers: [] },
    ])
    expect(result.ok).toBe(true)
    expect(parseCounselors([])).toEqual({ ok: true, value: [] })
  })

  it("id 없는 줄은 새 상담진: 직함을 받는다", () => {
    const result = parseCounselors([
      {
        name: "새상담",
        title: " 상담심리사 ",
        photoMediaId: 7,
        counselingDays: [],
        careers: [],
      },
    ])
    expect(result.ok && result.value[0]).toEqual({
      name: "새상담",
      title: "상담심리사",
      photoMediaId: 7,
      counselingDays: [],
      careers: [],
    })
  })

  it.each([
    ["이름 없음", { name: "", counselingDays: [], careers: [] }],
    ["일요일", { counselingDays: ["sun"], careers: [] }],
    ["요일 목록 아님", { counselingDays: "mon", careers: [] }],
    [
      "화면에 없는 약력 구분",
      { counselingDays: [], careers: [{ category: "award", content: "a" }] },
    ],
    [
      "약력 줄이 문자열 아님",
      { counselingDays: [], careers: [{ category: "career", content: 3 }] },
    ],
  ])("거부: %s", (_name, rest) => {
    expect(
      parseCounselors([{ id: 4, name: "상담", photoMediaId: 7, ...rest }]).ok,
    ).toBe(false)
  })

  it("거부: 새 상담진 직함 없음", () => {
    expect(
      parseCounselors([
        { name: "새상담", photoMediaId: 7, counselingDays: [], careers: [] },
      ]).ok,
    ).toBe(false)
  })
})

describe("mergeDoctorCareers", () => {
  it("세 칸은 화면 값으로 바꾸고 수상·논문 줄은 지우지 않고 뒤에 그대로 둔다", () => {
    expect(
      mergeDoctorCareers(
        [
          { category: "award", content: "수상1" },
          { category: "education", content: "옛 학력" },
          { category: "career", content: "옛 경력" },
          { category: "award", content: "논문2" },
        ],
        [
          { category: "affiliation", content: "학회" },
          { category: "education", content: "새 학력" },
        ],
      ),
    ).toEqual([
      { category: "education", content: "새 학력" },
      { category: "affiliation", content: "학회" },
      { category: "award", content: "수상1" },
      { category: "award", content: "논문2" },
    ])
  })

  it("새 원장(기존 줄 없음)은 화면 값만", () => {
    expect(
      mergeDoctorCareers([], [{ category: "career", content: "경력" }]),
    ).toEqual([{ category: "career", content: "경력" }])
  })
})

describe("mergeCounselorCareers", () => {
  it("자격·경력은 화면 값으로 바꾸고 다른 구분 줄은 그대로 둔다", () => {
    expect(
      mergeCounselorCareers(
        [
          { category: "education", content: "학력" },
          { category: "career", content: "옛 경력" },
          { category: "award", content: "수상" },
        ],
        [
          { category: "career", content: "새 경력" },
          { category: "affiliation", content: "새 자격" },
        ],
      ),
    ).toEqual([
      { category: "affiliation", content: "새 자격" },
      { category: "career", content: "새 경력" },
      { category: "education", content: "학력" },
      { category: "award", content: "수상" },
    ])
  })
})

describe("parseProgramItems", () => {
  const program = (patch: Record<string, unknown> = {}) => ({
    photoMediaId: 4,
    name: "rTMS",
    description: "자기장 치료",
    target: "우울증",
    ...patch,
  })

  it("공백을 지우고, 비운 이런 분께는 빼고 받는다", () => {
    expect(
      parseProgramItems(
        [
          program({ name: " rTMS ", description: " 자기장 치료 " }),
          program({ photoMediaId: 5, target: "  " }),
        ],
        2,
      ),
    ).toEqual({
      ok: true,
      value: [
        {
          photoMediaId: 4,
          name: "rTMS",
          description: "자기장 치료",
          target: "우울증",
        },
        { photoMediaId: 5, name: "rTMS", description: "자기장 치료" },
      ],
    })
  })

  it("이름·설명이 비거나 사진이 없으면 몇 번째인지 알려 준다", () => {
    expect(parseProgramItems([program(), program({ name: " " })], 2)).toEqual({
      ok: false,
      message: "2번째 프로그램: 이름을 입력해 주세요.",
    })
    expect(parseProgramItems([program({ description: "" })], 1)).toEqual({
      ok: false,
      message: "1번째 프로그램: 설명을 입력해 주세요.",
    })
    expect(parseProgramItems([program({ photoMediaId: 0 })], 1)).toEqual({
      ok: false,
      message: "1번째 프로그램: 사진을 골라 주세요.",
    })
  })

  it("지금 프로그램 수와 다르면(더하기·빼기) 거부한다", () => {
    const result = parseProgramItems([program()], 4)
    expect(result.ok).toBe(false)
    expect(!result.ok && result.message).toContain("새로 고친 뒤")
    expect(parseProgramItems([], 0).ok).toBe(false)
  })

  it("타입이 다른 값은 읽지 못한 것으로 본다", () => {
    expect(parseProgramItems("x", 1).ok).toBe(false)
    expect(parseProgramItems([program({ target: 3 })], 1)).toEqual({
      ok: false,
      message: "1번째 프로그램을 읽지 못했습니다.",
    })
  })
})

describe("parseFaqItems · planFaqSave", () => {
  it("빈 질문·빈 답·같은 id 두 번은 거부", () => {
    expect(parseFaqItems([{ question: " ", answer: "a" }])).toEqual({
      ok: false,
      message: "1번째 질문: 질문을 입력해 주세요.",
    })
    expect(parseFaqItems([{ id: 1, question: "q", answer: "" }]).ok).toBe(false)
    expect(
      parseFaqItems([
        { id: 1, question: "q", answer: "a" },
        { id: 1, question: "q2", answer: "a2" },
      ]).ok,
    ).toBe(false)
    expect(parseFaqItems([{ id: "1", question: "q", answer: "a" }]).ok).toBe(
      false,
    )
  })

  it("목록 대조로 만들기·고치기·지우기를 나누고 순서는 목록 순서", () => {
    const items = parseFaqItems([
      { id: 3, question: "셋", answer: "c" },
      { id: null, question: "새 질문", answer: "n" },
      { id: 1, question: "하나", answer: "a" },
    ])
    expect(items.ok).toBe(true)
    if (!items.ok) return
    expect(planFaqSave([1, 2, 3], items.value, [2])).toEqual({
      ok: true,
      value: {
        creates: [{ question: "새 질문", answer: "n", order: 2 }],
        updates: [
          { id: 3, question: "셋", answer: "c", order: 1 },
          { id: 1, question: "하나", answer: "a", order: 3 },
        ],
        deletes: [2],
      },
    })
  })

  it("DB 에 없는 id 가 있으면 거부(먼저 지워진 질문)", () => {
    expect(
      planFaqSave([1], [{ id: 9, question: "q", answer: "a" }], []).ok,
    ).toBe(false)
  })

  it("모두 지우면(화면이 다 지웠다고 보냄) 모두 지우기", () => {
    expect(planFaqSave([1, 2], [], [1, 2])).toEqual({
      ok: true,
      value: { creates: [], updates: [], deletes: [1, 2] },
    })
  })
})

describe("planStaffSave·planFaqSave 는 화면이 지운 id 만 지운다(목록에서 빠졌다고 추측하지 않음)", () => {
  it("다른 관리자가 그 사이 추가한 항목(이 화면 목록에 없음)은 지우지도 거절하지도 않는다", () => {
    const staff = planStaffSave(
      [1, 2, 9],
      [
        { id: 1, name: "a" },
        { id: 2, name: "b" },
      ],
      "원장",
      [],
    )
    expect(staff).toMatchObject({ ok: true, value: { deletes: [] } })

    const faq = planFaqSave([1, 9], [{ id: 1, question: "q", answer: "a" }], [])
    expect(faq).toMatchObject({ ok: true, value: { deletes: [] } })
  })

  it("지운 id 중 이미 없는 것·목록에 남아 있는 것·중복은 지우기에서 뺀다", () => {
    const plan = planStaffSave(
      [1, 2],
      [{ id: 1, name: "a" }],
      "원장",
      [2, 2, 1, 7],
    )
    expect(plan).toMatchObject({ ok: true, value: { deletes: [2] } })
  })
})

describe("parseDocIds", () => {
  it("문서 id(양의 정수)만 남긴다", () => {
    expect(parseDocIds([1, 0, -3, 2.5, "4", null, 5])).toEqual([1, 5])
    expect(parseDocIds("1,2")).toEqual([])
  })
})

describe("keptDoctorRooms(저장 뒤에도 남는 원장의 진료실)", () => {
  it("화면 목록에 없는 원장(다른 관리자가 그 사이 추가)의 진료실도 넣어, 같은 진료실에 새 원장을 넣지 못하게 한다", () => {
    // 화면은 1·2진료실 원장만 안다. 그 사이 다른 관리자가 3진료실 원장(id 9)을 추가했다
    const current = new Map<number, number | null>([
      [1, 1],
      [2, 2],
      [9, 3],
    ])
    const kept = keptDoctorRooms(current, [])
    expect(kept).toEqual([1, 2, 3])
    expect(checkDoctorRooms(kept, [3])).toMatch("3진료실")
  })

  it("화면이 지운 원장의 진료실은 빠져서 그 진료실에 새 원장을 넣을 수 있다", () => {
    const current = new Map<number, number | null>([
      [1, 1],
      [2, 2],
    ])
    const kept = keptDoctorRooms(current, [2])
    expect(kept).toEqual([1])
    expect(checkDoctorRooms(kept, [2])).toBeNull()
  })
})

describe("parseHomeHero", () => {
  it("줄마다 공백을 지우고 빈 줄은 뺀 제목, 공백을 지운 설명을 받는다", () => {
    expect(
      parseHomeHero({
        title: " 전문의 3인이 \r\n\n 함께 진료합니다 ",
        description: " 설명 한 줄 ",
      }),
    ).toEqual({
      ok: true,
      value: {
        title: "전문의 3인이\n함께 진료합니다",
        description: "설명 한 줄",
      },
    })
  })

  it("제목·설명이 비면 거부한다", () => {
    expect(parseHomeHero({ title: " \n ", description: "설명" })).toEqual({
      ok: false,
      message: "제목을 입력해 주세요.",
    })
    expect(parseHomeHero({ title: "제목", description: "  " })).toEqual({
      ok: false,
      message: "설명을 입력해 주세요.",
    })
  })

  it("제목이 세 줄을 넘으면 거부한다(첫 화면 모양이 깨진다)", () => {
    expect(
      parseHomeHero({ title: "하나\n둘\n셋\n넷", description: "설명" }),
    ).toEqual({ ok: false, message: "제목은 세 줄까지 쓸 수 있습니다." })
  })

  it("문자열이 아니면 거부한다", () => {
    for (const input of [null, "제목", { title: 1, description: "설명" }]) {
      expect(parseHomeHero(input).ok).toBe(false)
    }
  })
})

describe("parseClinicHours", () => {
  const day = (d: string, patch: Record<string, unknown> = {}) => ({
    day: d,
    isClosed: false,
    start: "10:00",
    end: "19:00",
    lunchStart: "13:00",
    lunchEnd: "14:30",
    ...patch,
  })
  const week = (patch: Record<string, Record<string, unknown>> = {}) =>
    ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) =>
      day(d, patch[d]),
    )

  it("월~일 7줄을 받고, 휴진 요일은 시각을 버리고, 빈 점심은 뺀다", () => {
    const parsed = parseClinicHours(
      week({
        sat: { start: "09:00", end: "13:00", lunchStart: "", lunchEnd: "" },
        sun: { isClosed: true },
      }),
    )
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.value[0]).toEqual({
      day: "mon",
      isClosed: false,
      start: "10:00",
      end: "19:00",
      lunchStart: "13:00",
      lunchEnd: "14:30",
    })
    expect(parsed.value[5]).toEqual({
      day: "sat",
      isClosed: false,
      start: "09:00",
      end: "13:00",
    })
    expect(parsed.value[6]).toEqual({ day: "sun", isClosed: true })
  })

  it("요일이 빠지거나 순서가 다르면 거부한다", () => {
    expect(parseClinicHours(week().slice(0, 6)).ok).toBe(false)
    const swapped = week()
    ;[swapped[0], swapped[1]] = [swapped[1], swapped[0]]
    expect(parseClinicHours(swapped).ok).toBe(false)
  })

  it("시각 형식이 틀리면 그 요일을 적어 거부한다", () => {
    expect(parseClinicHours(week({ tue: { start: "9시" } }))).toEqual({
      ok: false,
      message: "화요일: 시각을 다시 골라 주세요.",
    })
  })

  it("시작·종료 순서처럼 진료시간 규칙에 어긋나면 그 문구로 거부한다", () => {
    expect(parseClinicHours(week({ wed: { end: "09:00" } }))).toEqual({
      ok: false,
      message: "수요일: 종료 시각은 시작 시각보다 늦어야 합니다.",
    })
    expect(
      parseClinicHours(week({ thu: { lunchStart: "13:00", lunchEnd: "" } })),
    ).toEqual({
      ok: false,
      message: "목요일: 점심시간은 시작·종료를 모두 넣거나 모두 비워야 합니다.",
    })
  })
})

describe("parseBannerItems·planBannerSave", () => {
  const banner = (patch: Record<string, unknown> = {}) => ({
    id: 1,
    mediaId: 10,
    locationLabel: "접수대",
    isVisible: true,
    ...patch,
  })

  it("설명 공백을 지우고, 새 사진은 id 없이 받는다", () => {
    expect(
      parseBannerItems([
        banner({ locationLabel: " 접수대 " }),
        banner({ id: null, mediaId: 11, isVisible: false }),
      ]),
    ).toEqual({
      ok: true,
      value: [
        { id: 1, mediaId: 10, locationLabel: "접수대", isVisible: true },
        { mediaId: 11, locationLabel: "접수대", isVisible: false },
      ],
    })
  })

  it("사진이 없거나 설명이 비거나 같은 사진 줄이 두 번이면 거부한다", () => {
    expect(parseBannerItems([banner({ mediaId: null })])).toEqual({
      ok: false,
      message: "1번째 사진: 사진을 골라 주세요.",
    })
    expect(parseBannerItems([banner({ locationLabel: " " })])).toEqual({
      ok: false,
      message: "1번째 사진: 사진 설명을 입력해 주세요.",
    })
    expect(parseBannerItems([banner(), banner()]).ok).toBe(false)
    expect(parseBannerItems([banner({ isVisible: "yes" })]).ok).toBe(false)
  })

  it("목록 순서로 order 를 매기고 만들기·고치기·지우기로 나눈다", () => {
    const parsed = parseBannerItems([
      banner({ id: 2 }),
      banner({ id: null, mediaId: 12 }),
    ])
    if (!parsed.ok) throw new Error(parsed.message)
    expect(planBannerSave([1, 2, 3], parsed.value, [1])).toEqual({
      ok: true,
      value: {
        updates: [
          {
            id: 2,
            image: 10,
            locationLabel: "접수대",
            isVisible: true,
            order: 1,
          },
        ],
        creates: [
          { image: 12, locationLabel: "접수대", isVisible: true, order: 2 },
        ],
        // 화면에서 지운 1만 지운다. 다른 사람이 그 사이 추가했을 수 있는 3은 남긴다
        deletes: [1],
      },
    })
  })

  it("이미 지워진 사진을 고치려 하면 거부한다", () => {
    const parsed = parseBannerItems([banner({ id: 9 })])
    if (!parsed.ok) throw new Error(parsed.message)
    expect(planBannerSave([1], parsed.value, []).ok).toBe(false)
  })
})

describe("parseBookCovers", () => {
  it("책 id 와 표지 사진 id 를 받는다", () => {
    expect(
      parseBookCovers([
        { id: 1, coverMediaId: 10 },
        { id: 2, coverMediaId: 11 },
      ]),
    ).toEqual({
      ok: true,
      value: [
        { id: 1, coverMediaId: 10 },
        { id: 2, coverMediaId: 11 },
      ],
    })
  })

  it("표지가 없거나 같은 책이 두 번이면 거부한다", () => {
    expect(parseBookCovers([{ id: 1, coverMediaId: null }])).toEqual({
      ok: false,
      message: "1번째 책: 표지 사진을 골라 주세요.",
    })
    expect(
      parseBookCovers([
        { id: 1, coverMediaId: 10 },
        { id: 1, coverMediaId: 11 },
      ]).ok,
    ).toBe(false)
    expect(parseBookCovers("x").ok).toBe(false)
  })
})

describe("parseNewBooks", () => {
  it("원장 id·제목(공백 정리)·표지(없어도 됨)를 받는다", () => {
    expect(
      parseNewBooks([
        { tempId: -1, doctorId: 3, title: " 새 책 ", coverMediaId: 20 },
        { tempId: -2, doctorId: 3, title: "출간 예정 책", coverMediaId: null },
      ]),
    ).toEqual({
      ok: true,
      value: [
        { tempId: -1, doctorId: 3, title: "새 책", coverMediaId: 20 },
        { tempId: -2, doctorId: 3, title: "출간 예정 책" },
      ],
    })
  })

  it("역서가 이미 있는 원장 여럿의 새 책이 섞여도 보낸 순서 그대로 받는다", () => {
    // 저장은 이 순서대로 order 맨 뒤에 하나씩 붙이고, 이미 있는 책은 건드리지 않는다(content-actions.ts saveBooks)
    expect(
      parseNewBooks([
        { tempId: -1, doctorId: 3, title: "둘째 책", coverMediaId: null },
        { tempId: -2, doctorId: 5, title: "다른 원장 책", coverMediaId: 21 },
        { tempId: -3, doctorId: 3, title: "셋째 책", coverMediaId: null },
      ]),
    ).toEqual({
      ok: true,
      value: [
        { tempId: -1, doctorId: 3, title: "둘째 책" },
        { tempId: -2, doctorId: 5, title: "다른 원장 책", coverMediaId: 21 },
        { tempId: -3, doctorId: 3, title: "셋째 책" },
      ],
    })
  })

  it("제목이 비거나 원장·임시 id 를 읽지 못하면 거부한다", () => {
    expect(
      parseNewBooks([
        { tempId: -1, doctorId: 3, title: " ", coverMediaId: null },
      ]),
    ).toEqual({ ok: false, message: "1번째 새 역서: 제목을 입력해 주세요." })
    expect(
      parseNewBooks([
        { tempId: -1, doctorId: -5, title: "책", coverMediaId: null },
      ]).ok,
    ).toBe(false)
    expect(
      parseNewBooks([
        { tempId: 4, doctorId: 3, title: "책", coverMediaId: null },
      ]).ok,
    ).toBe(false)
    expect(parseNewBooks("x").ok).toBe(false)
  })
})

describe("parseBookRemovals", () => {
  it("책 id·원장 id 짝을 받는다. 같은 책도 원장이 다르면 받는다", () => {
    expect(
      parseBookRemovals([
        { id: 7, doctorId: 3 },
        { id: 7, doctorId: 5 },
      ]),
    ).toEqual({
      ok: true,
      value: [
        { id: 7, doctorId: 3 },
        { id: 7, doctorId: 5 },
      ],
    })
    expect(parseBookRemovals([])).toEqual({ ok: true, value: [] })
  })

  it("문서 id 가 아니거나 같은 짝이 두 번이면 거부한다", () => {
    expect(parseBookRemovals([{ id: -1, doctorId: 3 }]).ok).toBe(false)
    expect(parseBookRemovals([{ id: 7, doctorId: "3" }]).ok).toBe(false)
    expect(parseBookRemovals([{ id: 7 }]).ok).toBe(false)
    expect(
      parseBookRemovals([
        { id: 7, doctorId: 3 },
        { id: 7, doctorId: 3 },
      ]),
    ).toEqual({ ok: false, message: "같은 역서를 두 번 지웠습니다." })
    expect(parseBookRemovals("x").ok).toBe(false)
  })
})

describe("planBookRemoval", () => {
  it("그 원장 혼자 번역한 책은 지운다", () => {
    expect(planBookRemoval([3], 3)).toEqual({ kind: "delete" })
  })

  it("함께 번역한 책은 그 원장만 번역자에서 빼고 남긴다", () => {
    expect(planBookRemoval([3, 5], 3)).toEqual({
      kind: "unlink",
      translatorIds: [5],
    })
    expect(planBookRemoval([5, 3, 8], 3)).toEqual({
      kind: "unlink",
      translatorIds: [5, 8],
    })
  })

  it("두 원장이 같은 책을 모두 빼면 앞은 번역자에서 빼고 뒤는 지운다(저장 순서대로 다시 읽음)", () => {
    const first = planBookRemoval([3, 5], 3)
    expect(first).toEqual({ kind: "unlink", translatorIds: [5] })
    expect(
      planBookRemoval(first.kind === "unlink" ? first.translatorIds : [], 5),
    ).toEqual({ kind: "delete" })
  })

  it("이미 번역자가 아니면(다른 곳에서 바뀜) 아무것도 하지 않는다", () => {
    expect(planBookRemoval([5], 3)).toEqual({ kind: "skip" })
    expect(planBookRemoval([], 3)).toEqual({ kind: "skip" })
  })
})
