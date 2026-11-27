"use client"

import { useEffect } from "react"

import { fontWarmupSets } from "@/components/site/font-warmup-data"

// 공개 화면이 쓰는 글꼴 조각을 미리 불러 둔다(사용자 결정 2026-11-27). 아무것도 그리지 않는다.
// 한글 글꼴은 글자 묶음별 조각(fonts-3.css, 314개)이라 브라우저가 화면에 나온 글자의 조각만 그때 불러온다.
// 그래서 처음 가는 화면에서 새 글자가 기본 글꼴로 먼저 그려졌다가 0.05~0.2초 뒤에 바뀌었다(2026-11-27 실측, 진료 안내 7조각).
// 화면에 쓰는 글자는 선언 파일에 직접 넣은 글꼴(font-loader.tsx)이 맡는다. 여기서는 그 목록에 없는 글자
// (직원이 새로 쓰는 글)를 위해, 화면을 다 받은 뒤 한가할 때 본문 조각을 불러 둔다.
// - 이미 불러온 조각은 브라우저가 건너뛴다. 받은 파일은 오래 저장된다(/fonts, next.config.ts).
// - 데이터 절약 모드에서는 하지 않는다.

/** 글꼴 선언(fonts-3.css)이 붙었는지 다시 확인하는 간격(ms)과 횟수. font-loader.tsx 가 선언을 뒤에서 받는다 */
const DECLARED_CHECK_MS = 300
const DECLARED_CHECK_TRIES = 30

type SaveDataNavigator = Navigator & { connection?: { saveData?: boolean } }

function FontWarmup() {
  useEffect(() => {
    if ((navigator as SaveDataNavigator).connection?.saveData) return

    let cancelled = false
    let tries = 0
    let timer = 0

    function load() {
      if (cancelled) return
      for (const { font, text } of fontWarmupSets) {
        // 못 받은 조각은 그 화면에서 예전처럼 불러오므로 실패는 넘긴다
        document.fonts.load(font, text).catch(() => {})
      }
    }

    function whenIdle() {
      // requestIdleCallback 이 없는 브라우저(사파리 일부)는 잠깐 뒤에 받는다
      if (typeof window.requestIdleCallback === "function")
        window.requestIdleCallback(load)
      else timer = window.setTimeout(load, 200)
    }

    function start() {
      if (cancelled) return
      // 선언이 아직 없으면 불러올 조각을 찾지 못한다. 붙을 때까지 기다린다
      if (document.fonts.size === 0) {
        tries += 1
        if (tries < DECLARED_CHECK_TRIES)
          timer = window.setTimeout(start, DECLARED_CHECK_MS)
        return
      }
      // 화면을 다 받은 뒤(load) 한가할 때 받는다. 첫 화면의 사진·스크립트와 다투지 않는다
      if (document.readyState === "complete") whenIdle()
      else window.addEventListener("load", whenIdle, { once: true })
    }

    start()
    return () => {
      cancelled = true
      window.removeEventListener("load", whenIdle)
      window.clearTimeout(timer)
    }
  }, [])

  return null
}

export { FontWarmup }
