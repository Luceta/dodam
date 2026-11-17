"use client"

import { LogOutIcon, toast, useAuth, useConfig } from "@payloadcms/ui"
import { formatAdminURL } from "payload/shared"
import { useEffect, useState } from "react"

// 사이드바 맨 아래 로그아웃 버튼(admin.components.logout.Button). Payload 기본 버튼을 바꾼 이유:
// - 기본 버튼은 /admin/logout 화면으로 화면 안에서 옮겨 간 뒤 로그아웃한다. 그래서 로그아웃 뒤 브라우저 뒤로 가기를 누르면
//   빈 /admin/logout 화면이 다시 떠서 로그인 화면으로 넘어가지 않은 채 멈췄다(2026-11-14 개발·운영 빌드에서 재현).
//   또 Next 가 기억해 둔 이전 관리자 화면(접수 글 목록 포함)이 로그아웃 뒤에도 브라우저 메모리에 남았다.
//   여기서는 로그아웃 요청이 끝나면 로그인 화면을 새 문서로 불러온다(location.replace). 기억해 둔 화면이 모두 버려지고,
//   지금 화면은 방문 기록에서 로그인 화면으로 바뀐다.
// - 같은 브라우저의 다른 탭은 로그아웃해도 관리자 화면에 그대로 남아 있었다. 로그아웃하면 다른 탭에 알려 함께 로그인 화면으로 보낸다.
//   다른 기기·시간 만료처럼 알림이 오지 않는 경우를 위해, 탭이 다시 보일 때 로그인이 살아 있는지 확인한다.
// 모양과 자리는 Payload 기본 버튼과 같다(nav__log-out, (payload)/custom.scss 에서 사이드바 맨 아래에 붙인다).
const CHANNEL = "dodam-admin-auth"
const LOGGED_OUT = "logged-out"

function useLoginURL() {
  const { config } = useConfig()
  return formatAdminURL({
    adminRoute: config.routes.admin,
    path: config.admin.routes.login,
  })
}

function AdminLogout() {
  const { logOut } = useAuth()
  const loginURL = useLoginURL()
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const toLogin = () => window.location.replace(loginURL)
    const channel =
      typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel(CHANNEL)
    if (channel) {
      channel.onmessage = (event) => {
        if (event.data === LOGGED_OUT) toLogin()
      }
    }
    const checkSession = async () => {
      if (document.visibilityState !== "visible") return
      try {
        const response = await fetch("/api/users/me", {
          credentials: "include",
          cache: "no-store",
        })
        const body = (await response.json()) as { user?: unknown }
        if (response.ok && !body.user) toLogin()
      } catch {
        // 망이 끊긴 경우는 판단하지 않는다(다음에 탭이 보일 때 다시 확인한다)
      }
    }
    document.addEventListener("visibilitychange", checkSession)
    return () => {
      channel?.close()
      document.removeEventListener("visibilitychange", checkSession)
    }
  }, [loginURL])

  async function handleLogOut() {
    if (pending) return
    setPending(true)
    try {
      await logOut()
    } catch {
      // 로그아웃 요청이 실패하면 로그인이 살아 있어 로그인 화면이 다시 관리자 화면으로 보낸다. 여기서 알리고 멈춘다
      setPending(false)
      toast.error("로그아웃하지 못했습니다. 다시 시도해 주세요.")
      return
    }
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(CHANNEL)
      channel.postMessage(LOGGED_OUT)
      channel.close()
    }
    window.location.replace(loginURL)
  }

  return (
    <button
      type="button"
      className="nav__log-out"
      aria-label="로그아웃"
      title="로그아웃"
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={handleLogOut}
    >
      <LogOutIcon />
    </button>
  )
}

export { AdminLogout }
