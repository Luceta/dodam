// 블로그 RSS 파싱(F016). 형식은 네이버 블로그 RSS 2.0 실제 응답과 같다.
import { describe, expect, it } from "vitest"

import { parseBlogRss } from "./blog"

const item = (title: string, link: string, pubDate: string) => `
  <item>
    <author>jj_dodam</author>
    <title><![CDATA[${title}]]></title>
    <link><![CDATA[${link}]]></link>
    <description><![CDATA[본문 <img src="x"> ...]]></description>
    <pubDate>${pubDate}</pubDate>
  </item>`

describe("parseBlogRss", () => {
  it("제목·글 주소·게시 시각을 꺼내고 추적 쿼리를 뗀다", () => {
    const xml = `<rss><channel><title>도담</title>${item(
      "[용인정신과] 11월 진료 일정",
      "https://blog.naver.com/jj_dodam/224455463652?fromRss=true&trackingCode=rss",
      "Wed, 04 Nov 2026 01:43:30 +0900",
    )}</channel></rss>`
    expect(parseBlogRss(xml)).toEqual([
      {
        title: "[용인정신과] 11월 진료 일정",
        url: "https://blog.naver.com/jj_dodam/224455463652",
        publishedAt: "2026-11-03T16:43:30.000Z",
      },
    ])
  })

  it("필드가 빠졌거나 날짜가 틀린 항목은 건너뛴다", () => {
    const xml = `${item("", "https://a", "Wed, 04 Nov 2026 01:43:30 +0900")}${item(
      "글",
      "https://blog.naver.com/x/1",
      "날짜 아님",
    )}`
    expect(parseBlogRss(xml)).toEqual([])
  })

  it("RSS 가 아니면 빈 목록", () => {
    expect(parseBlogRss("<html>오류</html>")).toEqual([])
  })
})
