import {
  BookOpen,
  MapPin,
  MessageCircle,
  PenLine,
  Phone,
  type LucideIcon,
} from "lucide-react"
import { LuInstagram } from "react-icons/lu"
import type { IconType } from "react-icons"

import { clinicInfo } from "@/lib/dummy/clinic-info"

// 바로 연결 항목(F014). 모바일 메뉴와 데스크톱 고정 바가 같은 값을 읽는다.
// 아이콘은 선 아이콘만 쓴다(디자인 시스템). lucide-react 1.x 에 인스타그램이 없어 react-icons 의 Lucide 계열(Lu)에서 가져온다.
export type ContactLink = {
  key: string
  label: string
  href: string
  external: boolean
  icon: LucideIcon | IconType
}

const channel = (name: string) =>
  clinicInfo.kakaoChannels.find((item) => item.name === name)?.url ?? ""
const sns = (name: string) =>
  clinicInfo.snsLinks.find((item) => item.name === name)?.url ?? ""

const phone: ContactLink = {
  key: "phone",
  label: "전화",
  href: `tel:${clinicInfo.phone.replaceAll("-", "")}`,
  external: false,
  icon: Phone,
}
const location: ContactLink = {
  key: "location",
  label: "오시는 길",
  href: "/location",
  external: false,
  icon: MapPin,
}
const kakaoClinic: ContactLink = {
  key: "kakao-clinic",
  label: "카톡 의원",
  href: channel("의원"),
  external: true,
  icon: MessageCircle,
}
const kakaoLab: ContactLink = {
  key: "kakao-lab",
  label: "카톡 연구소",
  href: channel("연구소"),
  external: true,
  icon: MessageCircle,
}
const blog: ContactLink = {
  key: "blog",
  label: "블로그",
  href: sns("블로그"),
  external: true,
  icon: BookOpen,
}
const instagram: ContactLink = {
  key: "instagram",
  label: "인스타그램",
  href: sns("인스타그램"),
  external: true,
  icon: LuInstagram,
}
const writingRoom: ContactLink = {
  key: "writing-room",
  label: "글쓰는 진료실",
  href: sns("글쓰는 진료실"),
  external: true,
  icon: PenLine,
}

// 모바일 메뉴 "바로 연결" 6개
export const quickLinks: readonly ContactLink[] = [
  phone,
  kakaoClinic,
  kakaoLab,
  blog,
  instagram,
  writingRoom,
]

// 데스크톱 오른쪽 고정 바 6개
export const sideBarLinks: readonly ContactLink[] = [
  location,
  kakaoClinic,
  kakaoLab,
  blog,
  instagram,
  phone,
]

export { location as locationLink, phone as phoneLink }
