// PRD 16장 권한표(잠정값, 확인 필요 42·58번)를 코드의 접근 규칙에 대응시켜 역할별 기대값을 본다.
// 표의 값은 PRD 16장을 그대로 옮긴다. 어긋나면 코드를 고치기 전에 PRD 와 먼저 맞춘다.
// 아직 없는 기능의 행은 뺐다: 인스타그램 소식(Task 029), 엑셀 다운로드·감사 로그 조회(Task 027),
// 오늘접수 대기판(Task 028), 전화번호 검색(Task 026). 개인정보 동의 문구는 편집 화면이 없다(해당 없음).
import type { PayloadRequest } from 'payload'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }))

import { Banners } from './Banners'
import { Books } from './Books'
import { Faqs } from './Faqs'
import { Media } from './Media'
import { Notices } from './Notices'
import { Popups } from './Popups'
import { StaffMembers } from './StaffMembers'
import { Users } from './Users'
import {
  canDeleteIntake,
  canManageStaffAccounts,
  isActiveStaff,
} from './staff-access'
import { ClinicHours } from '../globals/ClinicHours'
import { ClinicInfo } from '../globals/ClinicInfo'
import { FacilityGallery } from '../globals/FacilityGallery'
import { HomeHero } from '../globals/HomeHero'
import { IntakeSettings } from '../globals/IntakeSettings'
import { TreatmentPrograms } from '../globals/TreatmentPrograms'
import {
  canUseContentScreen,
  type ContentScreen,
} from '../components/admin/content-roles'
import { staffNavItems } from '../components/admin/staff-nav-items'

type User = PayloadRequest['user']
type Who = 'director' | 'manager' | 'staff' | 'inactive' | 'guest'

const users: Record<Who, User> = {
  director: { id: 1, collection: 'users', role: 'director', isActive: true },
  manager: { id: 2, collection: 'users', role: 'manager', isActive: true },
  staff: { id: 3, collection: 'users', role: 'staff', isActive: true },
  // 비활성 원장: 역할과 상관없이 아무것도 못 한다
  inactive: { id: 4, collection: 'users', role: 'director', isActive: false },
  guest: null,
} as unknown as Record<Who, User>

// 접근 함수는 req.user 만 본다
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyAccess = ((args: any) => unknown) | undefined
const allows = (access: AnyAccess, user: User, id?: number) =>
  Boolean(access?.({ req: { user }, id }))

/** 컬렉션 쓰기(만들기·고치기·지우기)가 모두 열리는지 */
const canWriteCollection =
  (config: { access?: Record<string, AnyAccess> }) => (user: User) =>
    ['create', 'update', 'delete'].every((op) =>
      allows(config.access?.[op], user),
    )

const canUpdateGlobal =
  (config: { access?: Record<string, AnyAccess> }) => (user: User) =>
    allows(config.access?.update, user)

const canUseScreens =
  (...screens: ContentScreen[]) =>
  (user: User) =>
    screens.every((screen) => canUseContentScreen(user, screen))

const all =
  (...checks: ((user: User) => boolean)[]) =>
  (user: User) =>
    checks.every((check) => check(user))

const roleField = Users.fields.find(
  (field) => 'name' in field && field.name === 'role',
) as { access?: { update?: AnyAccess } }

type Row = {
  name: string
  check: (user: User) => boolean
  expected: Record<Who, boolean>
}

const onlyDirector = {
  director: true,
  manager: false,
  staff: false,
  inactive: false,
  guest: false,
}
const directorOrManager = { ...onlyDirector, manager: true }
const everyStaff = { ...directorOrManager, staff: true }

const rows: Row[] = [
  {
    // 초진접수 공지 화면의 저장 Server Action(intake-notice-actions.ts)도 isActiveStaff 로 본다
    name: '초진접수 공지 수정',
    check: all(canWriteCollection(Notices), isActiveStaff),
    expected: everyStaff,
  },
  {
    // 글마다·전체 삭제 서버 액션(actions.ts deleteIntakePost·deleteAllIntakePosts)과 버튼 표시가 같이 쓴다
    name: '초진 접수 글 지우기(글마다·전체)',
    check: canDeleteIntake,
    expected: directorOrManager,
  },
  {
    name: '팝업·홈 배너 수정',
    check: all(
      canWriteCollection(Popups),
      canWriteCollection(Banners),
      canUseScreens('home'),
    ),
    expected: directorOrManager,
  },
  {
    name: '진료시간 수정',
    check: all(canUpdateGlobal(ClinicHours), canUseScreens('hours')),
    expected: directorOrManager,
  },
  {
    name: '사진 업로드·교체·삭제, 내부시설 갤러리 수정',
    check: all(
      canWriteCollection(Media),
      canUpdateGlobal(FacilityGallery),
      canUseScreens('facilities'),
    ),
    expected: directorOrManager,
  },
  {
    name: '사진 파일 읽기(공개 화면 표시)',
    check: (user) => allows(Media.access?.read, user),
    expected: {
      director: true,
      manager: true,
      staff: true,
      inactive: true,
      guest: true,
    },
  },
  {
    name: '의료진·상담진·번역서·자주 묻는 질문 수정',
    check: all(
      canWriteCollection(StaffMembers),
      canWriteCollection(Books),
      canWriteCollection(Faqs),
      canUseScreens('doctors', 'counselors', 'faq'),
    ),
    expected: directorOrManager,
  },
  {
    name: '치료 프로그램 사진·내용 수정',
    check: all(canUpdateGlobal(TreatmentPrograms), canUseScreens('programs')),
    expected: directorOrManager,
  },
  {
    name: '홈 첫 화면 제목·설명 수정',
    check: all(canUpdateGlobal(HomeHero), canUseScreens('home')),
    expected: directorOrManager,
  },
  {
    name: '병원 기본정보(전화·주소·링크) 수정',
    check: canUpdateGlobal(ClinicInfo),
    expected: directorOrManager,
  },
  {
    name: '초진접수 열기/닫기 수정',
    check: canUpdateGlobal(IntakeSettings),
    expected: everyStaff,
  },
  {
    // 초진접수 목록·상세·원문 보기·병원 답변은 커스텀 뷰·Server Action 이 isActiveStaff 로 본다(intake-access.ts 는 기본 화면을 막는다)
    name: '초진접수 목록·원문 보기·상태 변경(병원 답변)',
    check: isActiveStaff,
    expected: everyStaff,
  },
  {
    // 원장 전용 관리자 계정 화면·서버 액션(requireDirector)·메뉴가 같은 판정을 쓴다. role 필드는 남의 계정만
    name: '계정 추가·삭제·역할 변경·임시 비밀번호 정하기',
    check: (user) =>
      canManageStaffAccounts(user) &&
      allows(roleField.access?.update, user, 99) &&
      !allows(roleField.access?.update, user, Number(user?.id)),
    expected: onlyDirector,
  },
]

describe('PRD 16장 권한표', () => {
  const whos = Object.keys(users) as Who[]
  it.each(rows)('$name', ({ check, expected }) => {
    const actual = Object.fromEntries(
      whos.map((who) => [who, check(users[who])]),
    )
    expect(actual).toEqual(expected)
  })
})

describe('역할별 왼쪽 메뉴', () => {
  const labels = (who: Who) =>
    staffNavItems(users[who]).map((item) => item.label)
  const content = [
    '홈 첫 화면',
    '진료시간',
    '내부시설',
    '의료진',
    '상담진',
    '치료 프로그램',
    '자주 묻는 질문',
  ]

  // 공지사항(일반 공지, 2026-12-23)은 초진접수 공지처럼 활성 계정 모두에게 보인다
  const everyone = ['초진접수', '공지사항']

  it('원장: 초진접수·공지사항 + 콘텐츠 메뉴 전부 + 관리자 계정', () => {
    expect(labels('director')).toEqual([...everyone, ...content, '관리자 계정'])
  })

  it('관리자: 초진접수·공지사항 + 콘텐츠 메뉴 전부', () => {
    expect(labels('manager')).toEqual([...everyone, ...content])
  })

  it('직원: 초진접수·공지사항만', () => {
    expect(labels('staff')).toEqual(everyone)
  })

  it('비활성·비로그인: 메뉴 없음', () => {
    expect(labels('inactive')).toEqual([])
    expect(labels('guest')).toEqual([])
  })
})
