"use client"

import { useId, useState, useTransition } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FieldError, FormField } from "@/components/site/form-field"
import { Input } from "@/components/site/input"

import { saveSiteVerification } from "./actions"

// 원장 전용 검색 등록 화면(/admin/search). 구글·네이버 소유 확인 코드를 넣고 저장한다.
// 저장하면 공개 화면 모든 페이지 head 에 바로 반영된다(캐시 태그 만료, actions.ts).
// 사이트맵 주소는 지금 접속한 도메인 기준이다. 병원 도메인으로 접속해 보면 그 주소가 보인다.
type Codes = { google: string; naver: string }

function SiteSearch({
  initial,
  sitemapUrl,
}: {
  initial: Codes
  sitemapUrl: string
}) {
  const formId = useId()
  const id = (name: string) => `${formId}-${name}`
  const [values, setValues] = useState<Codes>(initial)
  const [invalid, setInvalid] = useState<(keyof Codes)[]>([])
  const [message, setMessage] = useState<{
    kind: "done" | "error"
    text: string
  } | null>(null)
  const [pending, startTransition] = useTransition()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    startTransition(async () => {
      const result = await saveSiteVerification(values)
      if (result.ok && result.saved) {
        setValues(result.saved)
        setInvalid([])
        setMessage({
          kind: "done",
          text: "저장했습니다. 이제 구글·네이버 화면에서 소유 확인 버튼을 눌러 주세요.",
        })
      } else if (result.ok && result.invalid) {
        setInvalid(result.invalid)
        setMessage({
          kind: "error",
          text: "코드 형식이 맞지 않습니다. 복사한 HTML 태그를 그대로 붙여 넣어 주세요.",
        })
      } else {
        setMessage({
          kind: "error",
          text: "저장하지 못했습니다. 다시 시도해 주세요.",
        })
      }
    })
  }

  const fieldError = (name: keyof Codes) =>
    invalid.includes(name) ? "형식이 맞지 않습니다." : undefined

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-display-2 font-bold text-foreground">
          검색 등록
        </h1>
        <p className="text-body text-muted-foreground">
          병원 주소를 구글·네이버 검색에 등록할 때 쓰는 화면입니다. 병원
          도메인을 연결한 뒤에 해 주세요.
        </p>
      </div>

      <SiteCard>
        <h2 className="text-body-lg font-bold text-foreground">등록 순서</h2>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-body text-foreground">
          <li>
            구글 Search Console·네이버 서치어드바이저에서 병원 주소로 사이트를
            추가합니다.
          </li>
          <li>소유 확인 방법에서 HTML 태그를 골라 태그를 복사합니다.</li>
          <li>아래 칸에 붙여 넣고 저장합니다.</li>
          <li>각 사이트로 돌아가 소유 확인 버튼을 누릅니다.</li>
          <li>사이트맵 제출 칸에 아래 사이트맵 주소를 넣습니다.</li>
        </ol>
        <p className="mt-3 text-label break-all text-muted-foreground">
          사이트맵 주소(지금 접속한 주소 기준): {sitemapUrl}
        </p>
      </SiteCard>

      <SiteCard>
        <form
          onSubmit={submit}
          className="flex flex-col gap-4"
          aria-describedby={message ? id("message") : undefined}
        >
          <FormField
            id={id("google")}
            label="구글 소유 확인 코드"
            hint="태그 전체를 붙여 넣어도 content 값만 저장합니다. 비우고 저장하면 지웁니다."
            error={fieldError("google")}
          >
            <Input
              id={id("google")}
              name="google"
              autoComplete="off"
              value={values.google}
              onChange={(event) =>
                setValues({ ...values, google: event.target.value })
              }
              aria-invalid={invalid.includes("google") || undefined}
              aria-describedby={id("google-hint")}
            />
          </FormField>
          <FormField
            id={id("naver")}
            label="네이버 소유 확인 코드"
            hint="태그 전체를 붙여 넣어도 content 값만 저장합니다. 비우고 저장하면 지웁니다."
            error={fieldError("naver")}
          >
            <Input
              id={id("naver")}
              name="naver"
              autoComplete="off"
              value={values.naver}
              onChange={(event) =>
                setValues({ ...values, naver: event.target.value })
              }
              aria-invalid={invalid.includes("naver") || undefined}
              aria-describedby={id("naver-hint")}
            />
          </FormField>
          {message ? (
            <div
              id={id("message")}
              role={message.kind === "error" ? "alert" : "status"}
            >
              {message.kind === "error" ? (
                <FieldError>{message.text}</FieldError>
              ) : (
                <p className="text-label text-foreground">{message.text}</p>
              )}
            </div>
          ) : null}
          <div>
            <Button type="submit" disabled={pending}>
              저장
            </Button>
          </div>
        </form>
      </SiteCard>
    </div>
  )
}

export { SiteSearch }
