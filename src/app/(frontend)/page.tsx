// 빈 홈 골격. 섹션 순서는 PRD 11-1 홈(J안)을 따르며 내용은 Task 007 에서 채운다.
// 머리말·꼬리말·고정 바(F001, F014)는 공통 레이아웃 Task 에서 만든다.
const sections = [
  "첫 화면",
  "진료 일정 안내 줄",
  "치료 프로그램",
  "의료진",
  "처음 오시는 분께",
  "도담 소식",
  "문의",
] as const;

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 md:px-6">
      <h1 className="font-heading text-3xl font-bold text-foreground">
        도담정신건강의학과
      </h1>
      {sections.map((name) => (
        <section key={name} aria-label={name} className="mt-8">
          <h2 className="text-lg font-semibold text-muted-foreground">
            {name}
          </h2>
        </section>
      ))}
    </main>
  );
}
