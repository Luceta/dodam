import type { Metadata } from "next";

import { Breadcrumb } from "@/components/site/breadcrumb";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/site/accordion";
import { getFaqs } from "@/lib/content/queries";
import { pageMetadata } from "@/lib/metadata";

// 설명은 페이지 소개 문장이다. 질문 문구는 임시(확인 필요 35번)라 쓰지 않는다
export const metadata: Metadata = pageMetadata({
  title: "자주 묻는 질문",
  description: "더 궁금한 점은 전화나 카카오톡으로 물어봐 주세요.",
  path: "/faq",
});

// 자주 묻는 질문(F017). 메뉴·꼬리말 링크 없이 홈 카드에서만 들어온다.
// 와이어프레임 FaqG*: 설명 → 질문 목록만 있다(와이어프레임에 아래 버튼 줄은 없다. 초진 접수·전화·카카오톡은 머리말과 고정 바가 맡는다).
// 첫 질문을 펼친 상태로 그린다. aria-expanded 는 Base UI 아코디언이 맡는다.
export default async function Page() {
  const faqs = await getFaqs();
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      <Breadcrumb items={[{ label: "자주 묻는 질문" }]} />
      <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground">
        자주 묻는 질문
      </h1>
      <p className="mt-2 text-body text-muted-foreground">
        더 궁금한 점은 전화나 카카오톡으로 물어봐 주세요.
      </p>

      {/* 목록 폭은 880px 안팎, 위쪽 선은 진하게(line-control), 항목 사이는 연한 선이다 */}
      <Accordion
        className="mt-6 max-w-4xl border-t border-input"
        defaultValue={["1"]}
      >
        {faqs.map((faq) => (
          <AccordionItem key={faq.id} value={String(faq.id)}>
            {/* 질문은 h1 바로 아래 단계(h2)다. 기본 h3 이면 제목 단계를 건너뛴다 */}
            <AccordionTrigger headerRender={<h2 />}>
              <span>
                <span aria-hidden className="mr-2 text-primary">
                  Q
                </span>
                {faq.question}
              </span>
            </AccordionTrigger>
            <AccordionContent>{faq.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </main>
  );
}
