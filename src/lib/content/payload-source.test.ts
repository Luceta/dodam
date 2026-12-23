// Payload 문서 → 공개 화면 타입 변환(Task 023-5). DB 접속 없이 변환 규칙만 본다.
import { describe, expect, it } from "vitest"

import {
  richTextToPlain,
  toBook,
  toClinicInfo,
  toHomeHero,
  toIntakeCopy,
  toPublishedNotice,
  toStaffMember,
  toStaticImage,
  toTreatmentPrograms,
} from "./payload-source"

const paragraph = (...lines: string[]) => ({
  type: "paragraph",
  version: 1,
  children: lines.flatMap((text, index) => [
    ...(index > 0 ? [{ type: "linebreak", version: 1 }] : []),
    ...(text ? [{ type: "text", text, version: 1 }] : []),
  ]),
})
const lexical = (...children: unknown[]) => ({
  root: { type: "root", version: 1, children },
})

describe("toStaticImage", () => {
  it("media 의 url·alt 를 그대로 쓴다(로컬·Blob 공통)", () => {
    expect(
      toStaticImage(
        { id: 1, url: "/api/media/file/home-1.jpg", alt: "접수대 사진" },
        "t",
      ),
    ).toEqual({ src: "/api/media/file/home-1.jpg", alt: "접수대 사진" })
    expect(
      toStaticImage(
        {
          id: 2,
          url: "https://x.public.blob.vercel-storage.com/a.jpg",
          alt: "a",
        },
        "t",
      ).src,
    ).toBe("https://x.public.blob.vercel-storage.com/a.jpg")
  })

  it("관계가 비면 빈 src(화면이 자리 표시)를 준다", () => {
    expect(toStaticImage(null, "t")).toEqual({ src: "", alt: "" })
  })

  it("채워 읽지 않은 id 는 던진다", () => {
    expect(() => toStaticImage(3, "t")).toThrow()
  })
})

describe("richTextToPlain", () => {
  it("문단은 빈 줄, 문단 안 줄바꿈은 줄바꿈 하나다", () => {
    expect(
      richTextToPlain(
        lexical(paragraph("첫 줄", "둘째 줄"), paragraph("새 문단")),
      ),
    ).toBe("첫 줄\n둘째 줄\n\n새 문단")
  })

  it("본문이 없으면 빈 문자열", () => {
    expect(richTextToPlain(null)).toBe("")
    expect(richTextToPlain(undefined)).toBe("")
  })
})

const staffDoc = {
  id: 7,
  kind: "counselor",
  name: "가나다",
  title: "임상심리사",
  roomNumber: null,
  photo: { id: 1, url: "/api/media/file/a.jpg", alt: "사진" },
  summary: "요약",
  careers: [{ id: "x", category: "career", content: "경력" }],
  weeklySchedule: [],
  counselingDays: ["fri", "mon"],
  offersTesting: true,
  order: 1,
  isVisible: true,
}

describe("toStaffMember", () => {
  it("null 은 undefined 로, 배열 행 id 는 버리고, 상담 문구는 상담 요일에서 만든다", () => {
    expect(toStaffMember(staffDoc)).toEqual({
      id: 7,
      kind: "counselor",
      name: "가나다",
      title: "임상심리사",
      roomNumber: undefined,
      schedule: "월, 금요일 검사 및 상담",
      counselingDays: ["fri", "mon"],
      offersTesting: true,
      photo: { src: "/api/media/file/a.jpg", alt: "사진" },
      summary: "요약",
      careers: [{ category: "career", content: "경력" }],
      weeklySchedule: undefined,
      order: 1,
      isVisible: true,
    })
  })

  it("의사는 상담 값이 없다", () => {
    const doctor = toStaffMember({
      ...staffDoc,
      kind: "doctor",
      roomNumber: 1,
      weeklySchedule: [{ id: "y", day: "mon", status: "open" }],
    })
    expect(doctor.schedule).toBe(undefined)
    expect(doctor.counselingDays).toBe(undefined)
    expect(doctor.weeklySchedule).toEqual([{ day: "mon", status: "open" }])
  })

  it("오후만 진료하는 요일도 읽는다", () => {
    const doctor = toStaffMember({
      ...staffDoc,
      kind: "doctor",
      roomNumber: 1,
      weeklySchedule: [{ id: "z", day: "tue", status: "afternoonOnly" }],
    })
    expect(doctor.weeklySchedule).toEqual([
      { day: "tue", status: "afternoonOnly" },
    ])
  })

  it("필수 칸이 비면 던진다", () => {
    expect(() => toStaffMember({ ...staffDoc, name: null })).toThrow(/name/)
  })

  it("진료실 접수 마감 값이 없으면(마이그레이션 전 행) 마감 아님·문구 없음이다", () => {
    const doctor = toStaffMember({ ...staffDoc, kind: "doctor", roomNumber: 1 })
    expect(doctor.intakeClosed).toBe(false)
    expect(doctor.intakeClosedNotice).toBe(undefined)
  })

  it("원장의 접수 마감·마감 안내 문구를 읽는다(빈 문구는 없는 것으로)", () => {
    const base = { ...staffDoc, kind: "doctor", roomNumber: 1 }
    expect(
      toStaffMember({
        ...base,
        intakeClosed: true,
        intakeClosedNotice:
          "  1 진료실 접수가 마감되었습니다.\n2월 접수를 부탁드립니다. ",
      }),
    ).toMatchObject({
      intakeClosed: true,
      intakeClosedNotice:
        "1 진료실 접수가 마감되었습니다.\n2월 접수를 부탁드립니다.",
    })
    expect(
      toStaffMember({ ...base, intakeClosed: false, intakeClosedNotice: " " })
        .intakeClosedNotice,
    ).toBe(undefined)
  })

  it("상담진에는 접수 마감 값이 없다", () => {
    const counselor = toStaffMember({ ...staffDoc, intakeClosed: true })
    expect(counselor.intakeClosed).toBe(undefined)
  })
})

describe("toBook", () => {
  it("번역자는 채워 읽어도 id 만 남긴다", () => {
    expect(
      toBook({
        id: 1,
        title: "책",
        cover: null,
        translators: [{ id: 3, name: "가" }, 5],
        status: "published",
        purchaseUrl: null,
        order: 1,
      }),
    ).toEqual({
      id: 1,
      title: "책",
      cover: undefined,
      translators: [3, 5],
      status: "published",
      purchaseUrl: undefined,
      order: 1,
    })
  })
})

describe("toPublishedNotice", () => {
  const notice = {
    id: 1,
    title: "공지",
    body: null,
    category: "intake",
    isPinned: true,
    status: "published",
    publishedAt: "2026-09-19T15:00:00.000Z",
  }

  it("게시 공지를 평문 본문으로 바꾼다", () => {
    expect(toPublishedNotice(notice)).toMatchObject({
      body: "",
      status: "published",
    })
  })

  it("초안은 공개 화면에 내보내지 않는다(던진다)", () => {
    expect(() => toPublishedNotice({ ...notice, status: "draft" })).toThrow()
  })

  it("만든 뒤 다른 날에 고쳤으면 editedAt 을 둔다(화면 작성일이 수정일이 된다)", () => {
    const createdAt = "2026-11-14T03:22:16.310Z"
    expect(
      toPublishedNotice({
        ...notice,
        createdAt,
        updatedAt: "2026-11-16T07:40:58.221Z",
      }).editedAt,
    ).toBe("2026-11-16T07:40:58.221Z")
    expect(
      toPublishedNotice({ ...notice, createdAt, updatedAt: createdAt })
        .editedAt,
    ).toBeUndefined()
  })
})

describe("Global", () => {
  it("한 번도 저장되지 않은 Global 은 빈 값을 내보내지 않고 던진다", () => {
    expect(() => toClinicInfo({ id: 1, updatedAt: null })).toThrow(/시드/)
  })
})

describe("toTreatmentPrograms", () => {
  const photo = {
    id: 3,
    url: "/api/media/file/rtms.jpg",
    alt: "rTMS 치료 사진",
  }

  it("번호는 목록 순서에서 만들고, 비어 있는 이런 분께는 undefined", () => {
    expect(
      toTreatmentPrograms({
        updatedAt: "2026-11-15T01:00:00.000Z",
        items: [
          {
            id: "a",
            photo,
            name: "브레인맵",
            description: "평가",
            target: null,
          },
          {
            id: "b",
            photo,
            name: "rTMS",
            description: "치료",
            target: " 우울증 ",
          },
          {
            id: "c",
            photo: null,
            name: "면담",
            description: "상담",
            target: "",
          },
        ],
      }),
    ).toEqual([
      {
        number: "01",
        image: { src: "/api/media/file/rtms.jpg", alt: "rTMS 치료 사진" },
        name: "브레인맵",
        description: "평가",
        target: undefined,
      },
      {
        number: "02",
        image: { src: "/api/media/file/rtms.jpg", alt: "rTMS 치료 사진" },
        name: "rTMS",
        description: "치료",
        target: "우울증",
      },
      // 사진이 지워져 관계가 비면 자리 표시(빈 src)
      {
        number: "03",
        image: { src: "", alt: "" },
        name: "면담",
        description: "상담",
        target: undefined,
      },
    ])
  })

  it("시드 전(한 번도 저장 안 함)이면 던진다", () => {
    expect(() => toTreatmentPrograms({ updatedAt: null })).toThrow(/시드/)
  })
})

describe("toIntakeCopy", () => {
  it("저장한 다음 접수 일시·마감 안내문을 쓰고 나머지는 코드 데이터", () => {
    const copy = toIntakeCopy({
      nextOpenAt: "2027-01-10T02:00:00.000Z",
      closedNotice: "  1월 접수 안내  ",
    })
    expect(copy.nextOpenAt).toBe("2027-01-10T02:00:00.000Z")
    expect(copy.closedNotice).toBe("1월 접수 안내")
    expect(copy.formNotice).toContain("제목에는 개인정보를 쓰지 마세요")
  })

  it("한 번도 저장하지 않았거나 비었으면 일시는 null, 안내문은 기본 문장", () => {
    const copy = toIntakeCopy({
      isOpen: true,
      nextOpenAt: null,
      closedNotice: " ",
    })
    expect(copy.nextOpenAt).toBeNull()
    expect(copy.closedNotice).toContain("증상이 위급한 경우")
    expect(toIntakeCopy({}).nextOpenAt).toBeNull()
  })

  it("일시 형식이 틀리면 null(화면에 이상한 날짜를 보이지 않는다)", () => {
    expect(toIntakeCopy({ nextOpenAt: "2027-01-10" }).nextOpenAt).toBeNull()
  })
})

describe("toHomeHero", () => {
  it("저장한 제목을 줄마다 나누고 앞뒤 공백·빈 줄을 지운다", () => {
    const hero = toHomeHero({
      title: " 전문의 3인이 \n\n 함께 진료합니다 ",
      description: "  약물치료와 전문치료  ",
    })
    expect(hero).toEqual({
      titleLines: ["전문의 3인이", "함께 진료합니다"],
      description: "약물치료와 전문치료",
    })
  })

  it("한 번도 저장하지 않았거나 비었으면 코드 기본 문구", () => {
    for (const doc of [
      {},
      { title: null, description: null },
      { title: " \n ", description: " " },
    ]) {
      const hero = toHomeHero(doc)
      expect(hero.titleLines).toEqual(["전문의 3인이", "함께 진료합니다"])
      expect(hero.description).toContain("뉴로모듈레이션")
    }
  })
})
