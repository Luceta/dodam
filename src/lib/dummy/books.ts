// Phase 2 더미: 번역서(PRD 7-2). 공개된 네 표지를 연결했다. 출판사·연도는 원문에 없다(확인 필요 35번).
// 「주의가 산만한 게 아니라…」는 1·2진료실 원장 공통이라 한 권에 번역자 둘을 둔다.
import type { Book } from "@/lib/content/types"

export const books: readonly Book[] = [
  {
    id: 1,
    title: "자해청소년을 위한 DBT 워크북",
    cover: {
      src: "/images/books/book3.jpg",
      alt: "자해 청소년을 위한 DBT 워크북 표지",
    },
    translators: [1],
    status: "published",
    order: 1,
  },
  {
    id: 2,
    title: "변증행동치료 잘하기",
    cover: {
      src: "/images/books/4.jpg",
      alt: "변증행동치료 잘하기 표지",
    },
    translators: [1],
    status: "published",
    order: 2,
  },
  {
    id: 3,
    title: "청소년 및 성인을 위한 ADHD의 인지행동치료",
    cover: {
      src: "/images/books/book2.jpg",
      alt: "청소년 및 성인을 위한 ADHD의 인지행동치료 표지",
    },
    translators: [1],
    status: "published",
    order: 3,
  },
  {
    id: 4,
    title: "주의가 산만한 게 아니라, 세상이 너무 느린 거야",
    cover: {
      src: "/images/books/book1.jpg",
      alt: "주의가 산만한 게 아니라, 세상이 너무 느린 거야 표지",
    },
    translators: [1, 2],
    status: "published",
    order: 4,
  },
  {
    id: 5,
    title: "심상 다시 쓰기 : 이론과 실제",
    translators: [2],
    status: "upcoming",
    order: 5,
  },
]
