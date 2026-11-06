// 진료시간 코드 데이터(PRD 7-6). 2차에 Payload Global clinic-hours 로 옮긴다.
// 월~금 10:00-19:00(점심 13:00-14:30), 토 09:00-13:00(점심 없음), 일요일 휴진.
// 공휴일은 요일 표가 아니라 휴진(closures)으로 다룬다. 넣는 시점은 확인 필요 23번.
import type { ClinicHours, ClinicHoursDay, Weekday } from "@/lib/content/types"
import { kstTime } from "@/lib/kst"

const weekday = (day: Weekday): ClinicHoursDay => ({
  day,
  isClosed: false,
  start: kstTime("10:00"),
  end: kstTime("19:00"),
  lunchStart: kstTime("13:00"),
  lunchEnd: kstTime("14:30"),
})

export const clinicHours: ClinicHours = {
  weekly: [
    weekday("mon"),
    weekday("tue"),
    weekday("wed"),
    weekday("thu"),
    weekday("fri"),
    {
      day: "sat",
      isClosed: false,
      start: kstTime("09:00"),
      end: kstTime("13:00"),
    },
    { day: "sun", isClosed: true },
  ],
}
