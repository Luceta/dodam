// PRD 12-2 1차 코드 데이터의 타입.
// 필드 이름은 PRD 표와 같다. 2차에 같은 이름·필드로 Payload 컬렉션·Global 을 만들고
// 이 데이터를 시드로 옮기므로, 여기서 이름을 바꾸면 2차 이전 비용이 생긴다.
// 이 파일은 타입만 둔다. 값은 Task 009 에서 채운다.

// ---------------------------------------------------------------------------
// 공통 형식
// 날짜·일시는 2차 Payload `date` 필드가 UTC 로 저장하는 표기 그대로 코드 데이터에 둔다(PRD 18·19장).
// 시간대 변환은 저장하지 않고 표시·비교할 때만 한다(src/lib/kst.ts). 판단 기준은 한국 표준시(PRD 13-4).
// 브랜드 타입이라 평문 string 을 그대로 쓸 수 없다. 값은 kst.ts 의 생성 함수로 만든다.
// ---------------------------------------------------------------------------

/**
 * UTC 시점(ISO 8601, `Z`). 예: "2026-10-02T15:00:00.000Z"(= 한국 시각 2026-10-03 00:00).
 * 팝업 노출 기간, 다음 접수 일시처럼 한 시점을 가리키는 값과, 휴진·공지 게시일처럼
 * 달력 날짜를 가리키는 값 모두 이 표기를 쓴다. 날짜 값은 비교·표시 때 toKstDate 로 한국 날짜로 바꾼다.
 * 날짜 값을 UTC 자정("...T00:00:00.000Z")으로 써도 한국 시각으로는 같은 날 09:00 이라 같은 날짜가 된다.
 */
export type IsoDateTime = string & { readonly __brand: "IsoDateTime" }

/** 한국 날짜 "YYYY-MM-DD". 입력용이 아니라 toKstDate 의 결과 타입이다 */
export type KstDate = string & { readonly __brand: "KstDate" }

/**
 * 하루 중 시각(24시간) "HH:mm". 예: "10:00", "19:00".
 * 시점이 아니라 벽시계 시각이라 UTC 로 쓸 수 없다. Payload 에도 시각 전용 필드가 없어 문자열로 둔다.
 */
export type KstTime = string & { readonly __brand: "KstTime" }

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun"

/**
 * 1차 사진은 정적 파일이라 경로와 설명 글(alt)을 데이터에 적는다.
 * 2차에는 이 필드가 media.id 관계로 바뀐다(PRD 18장).
 */
export type StaticImage = {
  src: string
  alt: string
}

// ---------------------------------------------------------------------------
// 내부 id
// 1차에는 DB 가 없어 코드 데이터에 숫자 id 를 직접 둔다. 2차에 Payload 로 옮기면 이 값이
// 그대로 DB id(자동 증가 숫자)가 되도록 같은 값을 쓴다(PRD 13-1: idType 지정 없음).
// ---------------------------------------------------------------------------

/** 의료진·상담진 id. books.translators, closures.doctor 가 참조한다 */
export type StaffMemberId = number
/** 공지 id. /notices/[id] 주소에 쓰인다 */
export type NoticeId = number

// ---------------------------------------------------------------------------
// staff-members (의료진·상담진) — F003, F005, F007, F013
// ---------------------------------------------------------------------------

export type CareerCategory =
  | "education" // 학력·수련
  | "career" // 경력
  | "affiliation" // 학회·자격·연수
  | "award" // 수상·논문

export type StaffCareer = {
  category: CareerCategory
  content: string
}

/** 진료 / 휴진 / 오전만 / 오후만(사용자 요청 2026-12-15). 실제 값은 확인 필요 24번 */
export type WeeklyScheduleStatus =
  "open" | "closed" | "morningOnly" | "afternoonOnly"

export type StaffWeeklySchedule = {
  day: Weekday
  status: WeeklyScheduleStatus
}

export type StaffMember = {
  id: StaffMemberId
  kind: "doctor" | "counselor"
  name: string
  /** 직함: 원장, 임상심리사, 상담심리사 */
  title: string
  /** 진료실 번호(의사) */
  roomNumber?: number
  /**
   * 상담 요일 문구(상담). 예: "월, 금요일 검사 및 상담".
   * 2차에는 저장하지 않고 counselingDays·offersTesting 에서 만든다(src/lib/content/counseling.ts)
   */
  schedule?: string
  /** 상담 요일(상담, 2차). 1차 코드 데이터에는 없고 상담진 화면 표는 이 값에서 만든다 */
  counselingDays?: readonly Weekday[]
  /** 심리검사 담당 여부(상담, 2차). 켜면 요일 표 칸이 "검사·상담" */
  offersTesting?: boolean
  photo: StaticImage
  /** 한 줄 약력(홈 카드·다른 원장님 카드) */
  summary: string
  careers: readonly StaffCareer[]
  /** 원장별 진료 요일. 값은 확인 필요 24번 */
  weeklySchedule?: readonly StaffWeeklySchedule[]
  /**
   * 진료실별 초진 접수 마감(원장, 사용자 결정 2026-12-22). true 면 환자 글쓰기에서 이 진료실을 고를 수 없다.
   * 1차 코드 데이터·상담진에는 없다(없으면 마감 아님)
   */
  intakeClosed?: boolean
  /** 마감 안내 문구(여러 줄). 비어 있으면 안내창은 "{n}진료실 접수가 마감되었습니다." 한 줄 */
  intakeClosedNotice?: string
  order: number
  isVisible: boolean
  // 의료진 상세의 인사말·대표 자격은 와이어프레임에만 있고 원문이 없다.
  // 필드 추가 여부와 값은 확인 필요 35번에서 정한다. 그때까지 필드를 만들지 않는다.
}

// ---------------------------------------------------------------------------
// books (번역서) — F006
// ---------------------------------------------------------------------------

export type Book = {
  id: number
  title: string
  /** 표지. 출간 예정이면 없을 수 있다 */
  cover?: StaticImage
  /** 번역자(의사 프로필, 여러 명). 한 권이 두 원장의 역서로 중복되므로 책 단위로 한 번만 둔다 */
  translators: readonly StaffMemberId[]
  /** 출간 / 출간 예정 */
  status: "published" | "upcoming"
  purchaseUrl?: string
  order: number
}

// ---------------------------------------------------------------------------
// notices (공지사항) — F012, F013, F016
// ---------------------------------------------------------------------------

export type Notice = {
  id: NoticeId
  title: string
  /** 서식 있는 본문. 1차는 문자열, 2차 Payload 에서는 서식 텍스트(Lexical) */
  body: string
  /** 구분. "intake"(초진접수)는 게시판 상단에 고정 표시한다 */
  category: "general" | "intake"
  isPinned: boolean
  /** 게시 상태가 아니거나 publishedAt 이 미래면 주소는 404 */
  status: "draft" | "published"
  publishedAt: IsoDateTime
  /**
   * 게시한 뒤 실제로 고친 마지막 시각(만든 날·게시일보다 뒤 날짜일 때만). 홈페이지 작성일은 이 값이 있으면 이 값이다
   * (사용자 결정 2026-12-15, notices.ts noticeShownAt). 1차 코드 데이터에는 없다
   */
  editedAt?: IsoDateTime
}

/** 공개 화면에 내보낼 수 있는 공지. 초안은 이 타입이 될 수 없다 */
export type PublishedNotice = Notice & { status: "published" }

// ---------------------------------------------------------------------------
// banners (홈 사진) — F003
// ---------------------------------------------------------------------------

export type Banner = {
  id: number
  image: StaticImage
  /** 사진 위치 이름. 예: "접수대" */
  locationLabel: string
  order: number
  isVisible: boolean
}

// ---------------------------------------------------------------------------
// popups (팝업) — F004
// ---------------------------------------------------------------------------

export type Popup = {
  id: number
  title: string
  body: string
  /** "공지 전체 보기"로 연결할 공지(선택) */
  linkNotice?: NoticeId
  startsAt: IsoDateTime
  endsAt: IsoDateTime
  isActive: boolean
  /** 켜진 팝업 중 1위 하나만 홈에 표시한다 */
  priority: number
  /** "오늘 하루 보지 않기" 버튼 표시 여부 */
  allowHideToday: boolean
  /** "이 공지 다시 보지 않기" 버튼 표시 여부 */
  allowHideForever: boolean
  /** 본문이 바뀌면 증가. "보지 않기" 기록은 (팝업 id, 버전)으로 저장해 내용이 바뀌면 다시 보이게 한다 */
  contentVersion: number
}

// ---------------------------------------------------------------------------
// closures (휴진) — F002, F004, F011
// ---------------------------------------------------------------------------

export type Closure = {
  id: number
  /** 휴진 기간(KST 날짜). 하루면 같은 날 */
  startDate: IsoDateTime
  endDate: IsoDateTime
  /** 전체 휴진 / 원장 휴진 / 단축 진료 */
  kind: "full" | "doctor" | "shortened"
  /** 원장 휴진일 때 대상 */
  doctor?: StaffMemberId
  /** 단축 진료일 때 진료 시작·종료 */
  shortHours?: { start: KstTime; end: KstTime }
  /** 팝업·접힌 안내 줄에 보일 문구. 예: "개천절", "2진료실 원장 휴진" */
  homeLabel: string
  /** 안내 줄 표시 */
  showBanner: boolean
  /** 진료 일정 팝업에 포함 */
  includeInSchedule: boolean
}

// ---------------------------------------------------------------------------
// clinic-hours (진료시간, 2차 Global) — F002, F011, F014
// ---------------------------------------------------------------------------

export type ClinicHoursDay = {
  day: Weekday
  isClosed: boolean
  start?: KstTime
  end?: KstTime
  /** 점심시간. 토요일처럼 없으면 비운다 */
  lunchStart?: KstTime
  lunchEnd?: KstTime
}

export type ClinicHours = {
  /** 요일별 7개. 기간 휴진은 closures 가 맡는다. 공휴일 처리는 확인 필요 23번 */
  weekly: readonly ClinicHoursDay[]
}

// ---------------------------------------------------------------------------
// clinic-info (병원 기본정보, 2차 Global) — F001, F011, F014, F016
// ---------------------------------------------------------------------------

export type NamedLink = {
  name: string
  url: string
}

export type ClinicInfo = {
  /** 기관명 2개: 도담정신건강의학과 / 도담마음성장연구소 */
  clinicNames: readonly string[]
  phone: string
  address: string
  /** 지도 중심 좌표(위도·경도). 주소를 바꾸면 같이 바꾼다. 좌표를 미리 두면 브라우저에서 주소 검색을 하지 않아 지도가 바로 뜬다 */
  mapPosition: { lat: number; lng: number }
  transit: string
  parking: string
  kakaoChannels: readonly NamedLink[]
  snsLinks: readonly NamedLink[]
  /** 도담 소식에 쓰는 블로그 RSS 주소 */
  blogRssUrl: string
  /** 네이버 지도·카카오맵 링크. 비면 버튼을 숨긴다 */
  mapLinks: readonly NamedLink[]
  footerText: string
  /** 대표자, 사업자등록번호. 값은 확인 필요 16번 */
  representative?: string
  businessRegistrationNumber?: string
}

// ---------------------------------------------------------------------------
// facility-gallery (내부시설 사진, 2차 Global) — F010
// ---------------------------------------------------------------------------

export type FacilityPhoto = {
  photo: StaticImage
  /** 사진 아래 한 줄 설명. 비워도 된다(빈 문자열이면 공개 화면이 캡션 줄을 그리지 않는다) */
  caption: string
}

/** 시설 하나(공개 화면의 탭 하나). 이름·순서는 관리자가 정한다(사용자 승인 2026-12-23) */
export type FacilityZone = {
  /** 탭 이름. 예: "진료실" */
  name: string
  /** 목록 순서가 표시 순서다 */
  photos: readonly FacilityPhoto[]
}

export type FacilityGallery = {
  /** 목록 순서가 탭 순서다. 사진이 0장인 시설은 탭째 숨긴다 */
  zones: readonly FacilityZone[]
}

// ---------------------------------------------------------------------------
// treatment-programs (치료 프로그램, 2차 Global) — F009
// ---------------------------------------------------------------------------

export type TreatmentProgram = {
  /** 목록 순서에서 만든 번호. 예: "01" (저장하지 않는다) */
  number: string
  image: StaticImage
  name: string
  description: string
  /** "이런 분께" 대상. 비면 그 줄을 두지 않는다 */
  target?: string
}

// ---------------------------------------------------------------------------
// home-hero (홈 첫 화면 제목·설명, 2차 Global) — PRD 11-1 홈 2번
// ---------------------------------------------------------------------------

export type HomeHero = {
  /** 제목 줄. 한 줄씩 줄을 바꿔 보인다(최대 3줄). 예: ["전문의 3인이", "함께 진료합니다"] */
  titleLines: readonly string[]
  description: string
}

// ---------------------------------------------------------------------------
// intake-copy (초진 접수 문구, 2차에 intake-settings 로 합침) — F003, F004, F013
// ---------------------------------------------------------------------------

export type IntakeCopy = {
  /**
   * 다음 접수 일시. 화면 코드에 날짜를 직접 쓰지 않고 이 값에서 읽는다.
   * 직원이 관리자 초진접수 화면에서 고친다(intake-settings, 사용자 결정 2026-11-14: 2개월마다 바뀜). 정하지 않았으면 null.
   * 지난 일시는 화면에 보이지 않게 요청 시점에 거른다(lib/intake/next-open.ts)
   */
  nextOpenAt: IsoDateTime | null
  /** 마감 안내창의 안내문. 직원이 고치고, 비어 있으면 코드의 기본 문장 */
  closedNotice: string
  /** 글쓰기 화면 안내: 제목에 개인정보 금지, 대상 연령, 토요일 초진 불가 등 */
  formNotice: string
  /** 개인정보 동의 문구. 문구는 확인 필요 4번 */
  consentText: string
  consentVersion: number
}

// ---------------------------------------------------------------------------
// faqs (자주 묻는 질문) — F017
// ---------------------------------------------------------------------------

export type Faq = {
  id: number
  question: string
  answer: string
  order: number
}
