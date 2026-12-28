import { getClinicHours, getClinicInfo } from "@/lib/content/queries"
import { readOrHide } from "@/lib/content/read-or-hide"
import type { ClinicHoursDay } from "@/lib/content/types"
import { getSiteUrl } from "@/lib/site"

// 홈의 병원 구조화 데이터(PRD F015, schema.org MedicalClinic). next 문서 02-guides/json-ld.md 방식이다.
// 값은 모두 코드 데이터 조회 함수에서 읽는다. 데이터에 없는 값(좌표·가격대 등)은 넣지 않는다.
// - address: 주소 표기는 확인 필요 34번이라 나누지 않고 한 줄 그대로 둔다
// - sameAs: 공식 블로그·인스타그램·카카오톡 채널만. "글쓰는 진료실" 블로그는 확인 필요 29번이라 뺀다
const EXCLUDED_SAME_AS = new Set(["https://blog.naver.com/linmeii3"])

const schemaDay = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
} as const

// 요일별 진료시간 → 진료 구간(점심시간이 있으면 앞뒤 두 구간). 휴진 요일은 넣지 않는다
function openRanges(day: ClinicHoursDay): [string, string][] {
  if (day.isClosed || !day.start || !day.end) return []
  if (day.lunchStart && day.lunchEnd) {
    return [
      [day.start, day.lunchStart],
      [day.lunchEnd, day.end],
    ]
  }
  return [[day.start, day.end]]
}

// 같은 구간을 쓰는 요일끼리 묶는다(예: 월~금 10:00-13:00)
function openingHoursSpecification(weekly: readonly ClinicHoursDay[]) {
  const groups = new Map<
    string,
    { days: string[]; opens: string; closes: string }
  >()
  for (const day of weekly) {
    for (const [opens, closes] of openRanges(day)) {
      const key = `${opens}-${closes}`
      const group = groups.get(key) ?? { days: [], opens, closes }
      group.days.push(schemaDay[day.day])
      groups.set(key, group)
    }
  }
  return [...groups.values()].map(({ days, opens, closes }) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: days,
    opens,
    closes,
  }))
}

export async function ClinicJsonLd() {
  const siteUrl = await getSiteUrl()
  // 못 읽으면(DB 정지 등) 구조화 데이터만 뺀다. 화면에는 보이지 않는 값이라 본문을 오류로 만들지 않는다
  const data = await readOrHide("병원 구조화 데이터 읽기", () =>
    Promise.all([getClinicInfo(), getClinicHours()]),
  )
  if (!data) return null
  const [clinicInfo, clinicHours] = data
  const sameAs = [...clinicInfo.snsLinks, ...clinicInfo.kakaoChannels]
    .map((link) => link.url)
    .filter((url) => !EXCLUDED_SAME_AS.has(url))

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MedicalClinic",
    name: clinicInfo.clinicNames[0],
    url: siteUrl,
    image: `${siteUrl}/images/home/1.jpg`,
    telephone: clinicInfo.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: clinicInfo.address,
      addressCountry: "KR",
    },
    medicalSpecialty: "Psychiatric",
    openingHoursSpecification: openingHoursSpecification(clinicHours.weekly),
    sameAs,
  }

  return (
    <script
      type="application/ld+json"
      // JSON.stringify 는 "<" 를 그대로 두므로 </script> 로 스크립트가 끊기지 않게 유니코드로 바꾼다
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  )
}
