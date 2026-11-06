import type { ComponentType, SVGProps } from "react"
import { MapPin, PenLine, Phone, type LucideIcon } from "lucide-react"
import type { IconType } from "react-icons"
import { MdLocationOn, MdPhone } from "react-icons/md"
import { SiInstagram, SiNaver } from "react-icons/si"

import { KakaoBubbleIcon } from "@/components/site/brand-icons"
import { InstagramColorIcon } from "@/components/site/instagram-color-icon"

import type { ClinicInfo } from "@/lib/content/types"

// 바로 연결 항목(F014). 모바일 메뉴와 데스크톱 고정 바가 같은 값을 읽는다.
// 아이콘은 선 아이콘이 기본이고, 외부 서비스(카카오톡·네이버 블로그·인스타그램)만 브랜드 색 아이콘을 쓴다
// (디자인 시스템 README 아이콘 절의 예외, 사용자 결정 2026-11-02). 네이버 블로그 전용 아이콘이 없어 네이버 로고를 쓴다.
// 카카오톡은 와이어프레임의 둥근 말풍선을 노란 원 안에 두고, 인스타그램은 skill-icons 컬러 앱 아이콘이다(사용자 결정 2026-11-02).
// shortLabel 의 \n 은 오른쪽 고정 바에서 줄을 나누는 자리다("마음성장연구소"는 두 줄).
export type ContactLink = {
  key: string
  label: string
  href: string
  external: boolean
  icon: LucideIcon | IconType | ComponentType<SVGProps<SVGSVGElement>>
  // 채운 브랜드 아이콘이면 true. strokeWidth 를 넘기면 외곽선이 생겨 굵어지므로 넘기지 않는다
  brand: boolean
  // 브랜드 타일 색(앱 아이콘 모양). 브랜드 아이콘만 가진다. 카카오는 원이라 같은 칸의 둥근 사각형(네이버)보다
  // 면적이 작아 보여 1.1배 키운다(원 0.79 : 둥근 사각형 0.93, 2026-11-03 사용자 지시)
  tile?: string
  // 오른쪽 고정 바에서 쓰는 채운 아이콘(위치·전화). 가는 선 아이콘은 색이 있는 브랜드 아이콘 옆에서 연해 보여
  // 참고 사이트(밝은봄·하늘정신건강의학과)처럼 대표색의 채운 모양을 쓴다. 다른 화면의 선 아이콘(`icon`)은 그대로 둔다
  barIcon?: LucideIcon | IconType | ComponentType<SVGProps<SVGSVGElement>>
  // 참고 사이트 방식(단색 채운 아이콘) 비교안에서 쓰는 아이콘. 색은 currentColor 라 우리 대표색으로 칠한다
  monoIcon?: LucideIcon | IconType | ComponentType<SVGProps<SVGSVGElement>>
  // 오른쪽 고정 바처럼 좁은 곳에 쓰는 짧은 라벨(와이어프레임 "인스타")
  shortLabel?: string
  // 한 줄로 줄인 라벨. 56px 원 안에서 10px 로 읽히게 하는 비교안(compact)에서 쓴다
  compactLabel?: string
}

// 선 아이콘에만 굵기 1.5px 를 준다(디자인 시스템). 브랜드 아이콘은 그대로 둔다
export const iconStroke = (link: Pick<ContactLink, "brand">) =>
  link.brand ? {} : { strokeWidth: 1.5 }

// 병원 기본정보(getClinicInfo)에서 링크를 만든다. 부르는 쪽이 조회한 값을 넘긴다.
export function getContactLinks(info: ClinicInfo) {
  const channel = (name: string) =>
    info.kakaoChannels.find((item) => item.name === name)?.url ?? ""
  const sns = (name: string) =>
    info.snsLinks.find((item) => item.name === name)?.url ?? ""

  const phone: ContactLink = {
    key: "phone",
    label: "전화",
    href: `tel:${info.phone.replaceAll("-", "")}`,
    external: false,
    icon: Phone,
    brand: false,
    barIcon: MdPhone,
    monoIcon: MdPhone,
  }
  const location: ContactLink = {
    key: "location",
    label: "오시는 길",
    href: "/location",
    external: false,
    icon: MapPin,
    brand: false,
    barIcon: MdLocationOn,
    monoIcon: MdLocationOn,
  }
  const kakaoClinic: ContactLink = {
    key: "kakao-clinic",
    label: "카톡 의원",
    href: channel("의원"),
    external: true,
    icon: KakaoBubbleIcon,
    brand: true,
    tile: "scale-110 rounded-full bg-kakao text-kakao-foreground",
    shortLabel: "도담정신\n건강의학과",
    compactLabel: "병원",
    monoIcon: KakaoBubbleIcon,
  }
  const kakaoLab: ContactLink = {
    key: "kakao-lab",
    label: "카톡 연구소",
    href: channel("연구소"),
    external: true,
    icon: KakaoBubbleIcon,
    brand: true,
    tile: "scale-110 rounded-full bg-kakao text-kakao-foreground",
    shortLabel: "마음성장\n연구소",
    compactLabel: "연구소",
    monoIcon: KakaoBubbleIcon,
  }
  const blog: ContactLink = {
    key: "blog",
    label: "블로그",
    href: sns("블로그"),
    external: true,
    icon: SiNaver,
    brand: true,
    tile: "bg-naver text-naver-foreground",
    monoIcon: SiNaver,
  }
  const instagram: ContactLink = {
    key: "instagram",
    label: "인스타그램",
    href: sns("인스타그램"),
    external: true,
    icon: InstagramColorIcon,
    brand: true,
    shortLabel: "인스타",
    monoIcon: SiInstagram,
  }
  const writingRoom: ContactLink = {
    key: "writing-room",
    label: "글쓰는 진료실",
    href: sns("글쓰는 진료실"),
    external: true,
    icon: PenLine,
    brand: false,
  }

  return {
    // 모바일 메뉴 "바로 연결" 6개
    quickLinks: [phone, kakaoClinic, kakaoLab, blog, instagram, writingRoom],
    // 데스크톱 오른쪽 고정 바 6개
    sideBarLinks: [location, kakaoClinic, kakaoLab, blog, instagram, phone],
    kakaoClinicLink: kakaoClinic,
    kakaoLabLink: kakaoLab,
    locationLink: location,
    phoneLink: phone,
  } satisfies Record<string, ContactLink | readonly ContactLink[]>
}
