// 콘텐츠 조회 인터페이스 (PRD 13-5, 규칙 docs/guides/component-patterns.md 3.6).
// 화면 컴포넌트는 Payload 나 데이터 모듈을 직접 import 하지 않고 이 인터페이스의 함수만 부른다.
// 1차에는 코드 데이터를 읽고, 2차에는 같은 함수가 Payload 조회로 바뀐다. 화면 코드는 그대로다.
//
// 구현 규약 (구현체는 Task 009 에서 데이터와 함께 만든다):
//   - 모든 함수는 async 이고 "use cache" 를 둔다. cacheLife("max") 와 contentTags 의 cacheTag 를 함께 쓴다.
//   - 인자와 반환값은 직렬화 가능해야 한다(규칙 5.5).
//   - 함수 안에서 new Date(), cookies(), headers() 를 쓰지 않는다. 현재 시각이 필요한 비교
//     (공지 게시일, 팝업 노출 기간, 진료 상태)는 호출하는 쪽이 요청 시점에 Suspense 안에서 한다(PRD 13-4).
//   - 데이터를 못 읽었을 때 조용히 빈 배열이나 빈 객체를 돌려주지 않는다.

import type {
  Banner,
  Book,
  ClinicHours,
  ClinicInfo,
  Closure,
  FacilityGallery,
  Faq,
  HomeHero,
  IntakeCopy,
  NoticeId,
  Popup,
  PublishedNotice,
  StaffMember,
  TreatmentProgram,
} from "./types"

export type ContentProvider = {
  getStaffMembers: () => Promise<readonly StaffMember[]>
  getBooks: () => Promise<readonly Book[]>
  /** 게시 상태인 공지만(초안은 타입으로 막는다). 게시일이 미래인지는 호출하는 쪽이 현재 시각과 비교한다 */
  getNotices: () => Promise<readonly PublishedNotice[]>
  /** 없으면 undefined. 호출하는 쪽이 notFound() 로 처리한다 */
  getNoticeById: (id: NoticeId) => Promise<PublishedNotice | undefined>
  getBanners: () => Promise<readonly Banner[]>
  getPopups: () => Promise<readonly Popup[]>
  getClosures: () => Promise<readonly Closure[]>
  getClinicHours: () => Promise<ClinicHours>
  getClinicInfo: () => Promise<ClinicInfo>
  getFacilityGallery: () => Promise<FacilityGallery>
  /** 표시 순서대로. 번호(01~)는 순서에서 만든다 */
  getTreatmentPrograms: () => Promise<readonly TreatmentProgram[]>
  /** 홈 첫 화면 제목·설명. 비어 있으면 코드 기본 문구 */
  getHomeHero: () => Promise<HomeHero>
  getIntakeCopy: () => Promise<IntakeCopy>
  getFaqs: () => Promise<readonly Faq[]>
}
