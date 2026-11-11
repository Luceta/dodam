// 병원 기본정보 코드 데이터(PRD 7-6). 2차에 같은 필드로 Payload Global clinic-info 로 옮긴다.
// 주소 표기는 확인 필요 34번, 대표자·사업자등록번호는 값이 없어 비워 둔다(확인 필요 16번).
// 지도 앱 링크는 두 서비스의 주소 검색 주소다(비면 버튼을 숨긴다).
import type { ClinicInfo } from "@/lib/content/types"

export const clinicInfo: ClinicInfo = {
  clinicNames: ["도담정신건강의학과", "도담마음성장연구소"],
  phone: "031-897-5333",
  address: "경기도 용인시 기흥구 죽전로20 누리에뜰 A동 303호",
  // 네이버 지도 주소 검색 결과(2026-11-12, "죽전로 20 죽전누리에뜰"). 주소를 바꾸면 이 값도 같이 바꾼다
  mapPosition: { lat: 37.3199559, lng: 127.1107807 },
  transit:
    "분당선 죽전역 2번 출구에서 10분 도보 / 마을버스 50번, 24번 / 일반버스 660번",
  parking: "주차 가능",
  kakaoChannels: [
    { name: "의원", url: "https://pf.kakao.com/_PKIls" },
    { name: "연구소", url: "https://pf.kakao.com/_xnxgxiSn" },
  ],
  snsLinks: [
    { name: "블로그", url: "https://blog.naver.com/jj_dodam" },
    { name: "인스타그램", url: "https://www.instagram.com/dodam_mind" },
    // "글쓰는 진료실" 블로그를 공식 링크로 둘지는 확인 필요 29번
    { name: "글쓰는 진료실", url: "https://blog.naver.com/linmeii3" },
  ],
  // 네이버 블로그 jj_dodam 의 RSS 주소. 도담 소식에 쓴다(Task 011)
  blogRssUrl: "https://rss.blog.naver.com/jj_dodam.xml",
  mapLinks: [
    {
      name: "네이버 지도",
      url: `https://map.naver.com/p/search/${encodeURIComponent("경기도 용인시 기흥구 죽전로20 누리에뜰")}`,
    },
    {
      name: "카카오맵",
      url: `https://map.kakao.com/link/search/${encodeURIComponent("경기도 용인시 기흥구 죽전로 20 누리에뜰")}`,
    },
  ],
  footerText: "© 2026 LucasK. All rights reserved.",
}
