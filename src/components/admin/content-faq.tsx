import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FormField } from "@/components/site/form-field"
import { Input, Textarea } from "@/components/site/input"

import type { AdminFaq } from "./content-dummy"
import { ContentHeader } from "./content-shared"

// 2차 어드민 자주 묻는 질문 관리(어드민 와이어프레임 버전 8 #faq). 정적 마크업이다.
// 위쪽 막대에 "+ 질문 추가"와 저장, 아래에 질문 목록. 와이어프레임처럼 하나만 질문·답 편집 칸이 펼쳐져 있고
// 나머지는 질문 한 줄 + "고치기" 버튼이다. 추가·삭제·펼침·저장 동작은 Phase 6 에서 붙인다.
function AdminContentFaq({ faqs }: { faqs: readonly AdminFaq[] }) {
  return (
    <div className="flex flex-col gap-6">
      <ContentHeader
        title="자주 묻는 질문"
        actions={
          <Button type="button" variant="outline">
            + 질문 추가
          </Button>
        }
      />
      <SiteCard>
        <ul className="flex flex-col">
          {faqs.map((faq) => {
            const editorId = `faq-${faq.id}-editor`
            return faq.isOpen ? (
              <li
                key={faq.id}
                id={editorId}
                className="mb-2 flex flex-col gap-4 rounded-lg border border-input p-4"
              >
                <FormField id={`faq-${faq.id}-question`} label="질문">
                  <Input
                    id={`faq-${faq.id}-question`}
                    name={`faq-${faq.id}-question`}
                    defaultValue={faq.question}
                    autoComplete="off"
                  />
                </FormField>
                <FormField id={`faq-${faq.id}-answer`} label="답">
                  <Textarea
                    id={`faq-${faq.id}-answer`}
                    name={`faq-${faq.id}-answer`}
                    defaultValue={faq.answer}
                  />
                </FormField>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    className="px-2 text-muted-foreground"
                    aria-label={`${faq.question} 삭제`}
                  >
                    삭제
                  </Button>
                </div>
              </li>
            ) : (
              <li
                key={faq.id}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border py-3 last:border-b-0 last:pb-0"
              >
                <span className="min-w-0 flex-[1_1_12rem] text-body wrap-anywhere text-foreground">
                  {faq.question}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  aria-expanded={false}
                  aria-label={`${faq.question} 고치기`}
                >
                  고치기
                </Button>
              </li>
            )
          })}
        </ul>
      </SiteCard>
    </div>
  )
}

export { AdminContentFaq }
