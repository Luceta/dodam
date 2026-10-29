import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

// 목록: 모바일은 카드형(제목 한 줄 + 다음 줄 메타), md 이상은 표(PRD 6-1).
// 공지·초진 접수·어드민 목록이 같은 틀을 쓴다. 행 내용은 호출하는 쪽이 만든다.
type Column = { key: string; header: string; className?: string }

function ListTable({
  caption,
  columns,
  children,
  className,
}: {
  caption: string
  columns: readonly Column[]
  children: ReactNode
  className?: string
}) {
  return (
    <table className={cn("w-full border-collapse text-body", className)}>
      <caption className="sr-only">{caption}</caption>
      <thead className="hidden border-y border-border bg-secondary text-label md:table-header-group">
        <tr>
          {columns.map((column) => (
            <th
              key={column.key}
              scope="col"
              className={cn(
                "px-3 py-3 text-left font-medium",
                column.className,
              )}
            >
              {column.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="block md:table-row-group">{children}</tbody>
    </table>
  )
}

// 행: 모바일은 block 카드, md 이상은 table-row
function ListRow({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <tr
      className={cn(
        "block border-b border-border py-3 hover:bg-accent md:table-row md:py-0",
        className,
      )}
    >
      {children}
    </tr>
  )
}

function ListCell({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <td className={cn("block px-1 md:table-cell md:px-3 md:py-3", className)}>
      {children}
    </td>
  )
}

export { ListCell, ListRow, ListTable }
export type { Column }
