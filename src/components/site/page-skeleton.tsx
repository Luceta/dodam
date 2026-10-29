import type { ReactNode } from "react"

// 라우트 골격용 빈 페이지 틀. 제목(h1)만 있고 내용은 각 화면 Task 에서 채운다.
export function PageSkeleton({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 md:px-6"
    >
      <h1 className="font-heading text-3xl font-bold text-foreground">
        {title}
      </h1>
      {children}
    </main>
  )
}
