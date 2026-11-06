import { Phone } from "lucide-react";
import { KakaoBubbleIcon } from "@/components/site/brand-icons";

import { AnchorButton } from "@/components/site/link-button";
import { getContactLinks } from "@/components/site/contact-links";
import { hoursSummaryLine } from "@/lib/content/hours";
import { getClinicHours, getClinicInfo } from "@/lib/content/queries";

// 하단 문의 영역(F014, 홈에만). PRD F014: "제목 문구 없이 '대표전화' + 큰 번호", 진료시간 한 줄,
// 전화하기·카카오톡 문의 둥근 버튼, "심리검사·상담 문의는 도담마음성장연구소 카카오톡" 링크.
// 배치는 와이어프레임 HomeJFix(꼬리말 위, 페이지 바탕 + 실선, 가운데 정렬). 번호도 눌러서 걸리는 링크다(F014).
// 값은 clinic-info 에서만 읽는다. 카카오 노랑은 카카오톡 문의 버튼에만 쓰는 브랜드 예외다(PRD 6-5).
export async function ContactSection() {
  const [clinicInfo, clinicHours] = await Promise.all([
    getClinicInfo(),
    getClinicHours(),
  ]);
  const { phoneLink } = getContactLinks(clinicInfo);
  const clinicChannel = clinicInfo.kakaoChannels.find((c) => c.name === "의원");
  const labChannel = clinicInfo.kakaoChannels.find((c) => c.name === "연구소");

  return (
    <section aria-labelledby="contact-title" className="border-t border-input">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-2 px-4 side-bar-gutter py-10 text-center md:px-6 md:py-16">
        <p id="contact-title" className="text-label text-muted-foreground">
          대표전화
        </p>
        <a
          href={phoneLink.href}
          className="inline-flex min-h-11 items-center font-heading text-display-2 text-foreground transition-colors hover:text-main-hover active:text-main-hover"
        >
          {clinicInfo.phone}
        </a>
        <p className="max-w-3xl text-body break-keep text-muted-foreground">
          {hoursSummaryLine(clinicHours)}
        </p>
        <div className="mt-4 flex w-full flex-col items-stretch gap-4 md:w-auto md:flex-row md:justify-center">
          <AnchorButton
            href={phoneLink.href}
            className="min-h-14 rounded-full px-6 text-body font-bold"
          >
            <Phone className="size-5" strokeWidth={1.5} aria-hidden />
            전화하기
          </AnchorButton>
          {clinicChannel ? (
            <AnchorButton
              href={clinicChannel.url}
              target="_blank"
              rel="noopener noreferrer"
              variant="kakao"
              className="min-h-14 rounded-full px-6 text-body font-bold"
            >
              <KakaoBubbleIcon className="size-5" aria-hidden />
              카카오톡 문의
            </AnchorButton>
          ) : null}
        </div>
        {labChannel ? (
          <a
            href={labChannel.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center text-label break-keep text-foreground underline underline-offset-4"
          >
            심리검사·상담 문의는 {clinicInfo.clinicNames[1]} 카카오톡
          </a>
        ) : null}
      </div>
    </section>
  );
}
