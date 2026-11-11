import { connection } from "next/server"
import { Suspense } from "react"

// 아무것도 그리지 않는 동적 표시(next 문서 generate-metadata.md "With Cache Components").
// (frontend) 레이아웃의 generateMetadata 는 요청 Host(headers())로 사이트 주소를 만들어 요청 시점에 돈다.
// 나머지 화면이 모두 정적이면 Next 가 "의도한 것인지" 표시를 요구하므로 이 컴포넌트를 <Suspense> 안에 둔다.
// 본문 정적 셸은 그대로 빌드 때 만들어진다.
async function Connection() {
  await connection()
  return null
}

export function DynamicMarker() {
  return (
    <Suspense fallback={null}>
      <Connection />
    </Suspense>
  )
}
