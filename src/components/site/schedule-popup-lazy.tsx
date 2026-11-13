"use client"

import dynamic from "next/dynamic"

// 진료 일정 팝업(다이얼로그 라이브러리 포함)을 첫 화면 스크립트에서 떼어 낸다.
// 노출 중인 팝업이 있을 때만 이 컴포넌트가 그려지므로 그때만 받는다. 서버 렌더링은 그대로라
// 접힌 줄(오시는 길)은 처음부터 HTML 에 있다(next 문서 lazy-loading.md: 서버 컴포넌트에서 직접
// dynamic 으로 불러오면 나눠 받지 않아 클라이언트 컴포넌트 안에서 부른다)
const SchedulePopup = dynamic(() =>
  import("@/components/site/schedule-popup").then((mod) => mod.SchedulePopup),
)

export { SchedulePopup }
