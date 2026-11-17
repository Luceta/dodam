import "server-only"

import { headers } from "next/headers"

import {
  currentDeployEnv,
  deployPlatform,
  isPreviewDeployment,
  platformProductionUrl,
} from "./deploy-platform"

// 공개 사이트 주소를 요청마다 접속한 도메인(Host)에서 읽는다(사용자 결정: 도메인을 붙이면 다시 배포하지 않고 바로 따라간다).
// canonical·og:url·sitemap·robots·구조화 데이터가 모두 이 값을 쓴다.
// headers() 는 요청 시점 API 라 부르는 쪽은 Cache Components 규칙을 따른다
// (generateMetadata 는 페이지에 동적 표시가 있어야 하고, 컴포넌트는 <Suspense> 안에서 부른다).
// 1. NEXT_PUBLIC_SITE_URL: 대표 주소를 고정하고 싶을 때만 넣는다(빌드 때 고정). 보통 비워 둔다
// 2. 요청의 x-forwarded-host(없으면 host). 로컬이 아니면 https
// 3. Host 를 읽을 수 없으면 배포 플랫폼이 알려 주는 운영 주소, 그것도 없으면 로컬 개발 주소
const LOCAL_SITE_URL = "http://localhost:3108"

// 호스트 이름(포트 포함)만 받는다. 이상한 값이 주소에 섞이지 않게 한다
const HOST_PATTERN = /^[a-z0-9.-]+(:\d+)?$/i

function firstValue(value: string | null): string {
  return (value ?? "").split(",")[0].trim()
}

/** 요청의 호스트 이름(소문자, 포트 포함). 읽을 수 없으면 빈 문자열 */
export async function getRequestHost(): Promise<string> {
  const requestHeaders = await headers()
  const host = firstValue(
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host"),
  ).toLowerCase()
  return HOST_PATTERN.test(host) ? host : ""
}

function isLocalHost(host: string) {
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
}

/** 끝에 / 가 없는 사이트 주소. 예: "https://www.dodam-clinic.kr" */
export async function getSiteUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (configured) return configured.replace(/\/+$/, "")

  // 로컬 주소가 아니면 https 로 둔다. Vercel·Netlify 는 https 로 서비스하고(http 는 https 로 넘김),
  // next start 는 x-forwarded-proto 를 http 로 채워 로컬 검증 때 주소가 http 로 잘못 나온다
  const host = await getRequestHost()
  if (host) return `${isLocalHost(host) ? "http" : "https"}://${host}`

  const platformUrl = platformProductionUrl(
    deployPlatform(currentDeployEnv()),
    {
      VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
      URL: process.env.URL,
    },
  )
  return platformUrl ?? LOCAL_SITE_URL
}

/** "/doctors/1" → "https://…/doctors/1" */
export async function getAbsoluteUrl(path: string): Promise<string> {
  const siteUrl = await getSiteUrl()
  return path === "/" ? siteUrl : `${siteUrl}${path}`
}

/**
 * 미리보기·개발 배포(Vercel VERCEL_ENV=preview|development, Netlify CONTEXT=deploy-preview|branch-deploy|dev)는
 * 주소와 관계없이 검색에서 뺀다. 플랫폼 밖(로컬 next build·start 등)은 허용으로 본다(deploy-platform.ts)
 */
export const isIndexableDeployment = !isPreviewDeployment(currentDeployEnv())
