import { notFound } from "next/navigation";

// 어떤 경로와도 맞지 않는 주소를 (frontend)/not-found.tsx 로 보낸다 (PRD 13-5).
export default function Page() {
  notFound();
}
