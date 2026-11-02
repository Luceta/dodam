// Phase 2 더미: 의료진·상담진(PRD 7-2, 7-3). Task 009 에서 ContentProvider.getStaffMembers 로 바뀐다.
// 사진은 public/images 의 정적 파일이다. 원장별 진료 요일은 병원이 준 고정 휴진 표다.
// 인사말·대표 자격은 원문이 없어 필드를 만들지 않았다(확인 필요 35번).
import type {
  StaffCareer,
  StaffMember,
  StaffWeeklySchedule,
  Weekday,
} from "@/lib/content/types"

const careers = (
  category: StaffCareer["category"],
  items: readonly string[],
): StaffCareer[] => items.map((content) => ({ category, content }))

// 원장별 고정 휴진(병원 "진료 일정안내" 표, 2026-10-29 사용자 제공). 월~토만 있고 쓰지 않은 요일은 진료다.
// 1진료실은 수요일 휴진·금요일 오후 휴진, 2진료실 월·목 휴진, 3진료실 화·금 휴진이다. 토요일은 모두 진료다.
const weekdays: readonly Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat"]
const week = (
  off: Partial<Record<Weekday, "closed" | "morningOnly">>,
): StaffWeeklySchedule[] =>
  weekdays.map((day) => ({ day, status: off[day] ?? "open" }))

export const staffMembers: readonly StaffMember[] = [
  {
    id: 1,
    kind: "doctor",
    name: "임미정",
    title: "원장",
    roomNumber: 1,
    photo: { src: "/images/doctors/임미정.jpg", alt: "임미정 원장 사진" },
    summary: "이화여자대학교 의과대학 졸업 · 국립정신건강센터 전문의 취득",
    careers: [
      ...careers("education", [
        "이화여자대학교 의과대학 졸업",
        "국립정신건강센터 정신건강의학과 전문의 취득",
      ]),
      ...careers("career", [
        "전) 두드림 정신건강의학과의원 부원장",
        "전) 평택 윤 정신건강의학과의원 진료원장",
        "전) 희망병원 부원장",
        "전) 경기 정신건강의학과의원 부원장",
      ]),
      ...careers("affiliation", [
        "대한소아청소년정신의학회 정회원",
        "한국정신분석학회 준회원",
        "대한정서인지행동의학회 평생회원",
        "정량화뇌파 국제 자격증(QEEG-Diplomate) 취득",
        "TMS 전문가교육 이수",
        "Intensively Trained in DBT 이수",
      ]),
    ],
    weeklySchedule: week({ wed: "closed", fri: "morningOnly" }),
    order: 1,
    isVisible: true,
  },
  {
    id: 2,
    kind: "doctor",
    name: "박미희",
    title: "원장",
    roomNumber: 2,
    photo: { src: "/images/doctors/박미희.jpg", alt: "박미희 원장 사진" },
    summary: "순천향대학교 의과대학 및 대학원 졸업 · 순천향대학교 전문의 취득",
    careers: [
      ...careers("education", [
        "순천향대학교 의과대학 및 대학원 졸업",
        "순천향대학교 정신건강의학과 전문의 취득",
        "순천향대학교 천안병원 외래교수",
      ]),
      ...careers("career", [
        "전) 청평우리병원 진료과장",
        "전) 오산한국병원 진료과장",
        "전) 가평 정신건강증진센터 자문의",
        "전) 오산 행복주는의원 부원장",
      ]),
      ...careers("affiliation", [
        "대한신경정신의학회 정회원",
        "대한불안의학회 정회원",
        "대한분석치료학회 준회원",
        "학교폭력 진료 전문화 교육 수료",
        "정서중심 부부치료 externship 수료",
        "도식양식치료 워크샵 수료",
      ]),
    ],
    weeklySchedule: week({ mon: "closed", thu: "closed" }),
    order: 2,
    isVisible: true,
  },
  {
    id: 3,
    kind: "doctor",
    name: "윤예인",
    title: "원장",
    roomNumber: 3,
    photo: { src: "/images/doctors/윤예인.jpg", alt: "윤예인 원장 사진" },
    summary: "한림대학교 의과대학 졸업 · 국립정신건강센터 전문의 취득",
    careers: [
      ...careers("education", [
        "한림대학교 의과대학 졸업",
        "국립정신건강센터 정신건강의학과 전문의 취득",
      ]),
      ...careers("affiliation", [
        "대한신경정신의학회 정회원",
        "대한정서인지행동의학회 평생회원",
        "대한수면의학회 준회원",
        "대한정서인지행동의학회 일상에 적용하는 변증행동치료(DBT) 원리와 기술 워크숍 수료",
      ]),
      ...careers("award", [
        "한국 중독정신의학회 2026년도 최우수논문상 수상 논문 「소아 청소년의 일주기 유형이 인터넷/스마트폰 중독에 미치는 영향 : 충동성과 공격성의 매개효과를 중심으로」, 제1저자",
      ]),
    ],
    weeklySchedule: week({ tue: "closed", fri: "closed" }),
    order: 3,
    isVisible: true,
  },
  // 상담진: 자격은 affiliation, 경력·연수는 career 로 둔다. 원문 오타는 확인 필요 33번이라 그대로 옮겼다.
  {
    id: 4,
    kind: "counselor",
    name: "장수진",
    title: "임상심리사",
    schedule: "월, 금요일 검사 및 상담",
    photo: {
      src: "/images/counselor/장수진.png",
      alt: "장수진 임상심리사 사진",
    },
    summary: "월, 금요일 검사 및 상담",
    careers: [
      ...careers("affiliation", [
        "임상심리전문가",
        "임상심리사 1급",
        "청소년상담사 2급",
      ]),
      ...careers("career", [
        "경기남부경찰청 범죄피해평가전문가",
        "우리두리아동발달센터 심리검사",
        "용인청소년상담복지센터 및 다수 의료기관에서 심리검사 및 상담",
      ]),
    ],
    order: 4,
    isVisible: true,
  },
  {
    id: 5,
    kind: "counselor",
    name: "손은율",
    title: "임상심리사",
    schedule: "화, 목요일 상담",
    photo: {
      src: "/images/counselor/손은율.jpg",
      alt: "손은율 임상심리사 사진",
    },
    summary: "화, 목요일 상담",
    careers: [
      ...careers("affiliation", [
        "임상심리사 1급",
        "놀이심리상담사 1급",
        "청소년상담사 2급",
        "청소년학습코칭 TLC 3급",
        "인지학습심리상담사 2급",
        "직업상담사 2급",
      ]),
      ...careers("career", [
        "수원 마음성장 누림프로젝트 선별평가팀 공동연구원",
        "정신건강전문가를 위한 DBT 기술훈련학교 수료",
        "화성시 돌봄센터 집단상담, 부모특강",
        "EAP(근로자지원프로그램) 상담 경력 등",
      ]),
    ],
    order: 5,
    isVisible: true,
  },
  {
    id: 6,
    kind: "counselor",
    name: "임영화",
    title: "상담심리사",
    schedule: "수, 금, 토요일 상담",
    photo: {
      src: "/images/counselor/임영화.jpg",
      alt: "임영화 상담심리사 사진",
    },
    summary: "수, 금, 토요일 상담",
    careers: [
      ...careers("affiliation", [
        "상담심리사 2급",
        "청소년상담사 1급",
        "인지학습상담사 2급",
      ]),
      ...careers("career", [
        "우리두리아동청소년발달센터 상담",
        "경기도 재난심리회복지원센터 위촉상담",
        "시립보라매인터넷중독예방 집단상담",
        "다수 기관 심리상담 및 심리상담",
      ]),
    ],
    order: 6,
    isVisible: true,
  },
]

export const doctorMembers = staffMembers.filter((m) => m.kind === "doctor")
export const counselorMembers = staffMembers.filter(
  (m) => m.kind === "counselor",
)

// 요일별 상담 표(PRD 7-3, 와이어프레임 상담진 2안 CounselorE2*): 상담사 × 월~토.
// services 는 2안의 담당 줄("심리검사 · 심리상담")과 다른 선생님 카드 줄에 쓴다. 7-3 요일 문구에서
// "검사"가 있는 분만 심리검사를 넣었다. 상담 시간·예약 방법은 확인 필요 35번.
export const counselingWeekdays = ["월", "화", "수", "목", "금", "토"] as const

export const counselingMatrix = [
  {
    memberId: 4,
    dayLabel: "월·금요일",
    services: ["심리검사", "심리상담"],
    days: { 월: "검사·상담", 금: "검사·상담" },
  },
  {
    memberId: 5,
    dayLabel: "화·목요일",
    services: ["심리상담"],
    days: { 화: "상담", 목: "상담" },
  },
  {
    memberId: 6,
    dayLabel: "수·금·토요일",
    services: ["심리상담"],
    days: { 수: "상담", 금: "상담", 토: "상담" },
  },
] as const satisfies readonly {
  memberId: number
  dayLabel: string
  services: readonly string[]
  days: Partial<Record<(typeof counselingWeekdays)[number], string>>
}[]
