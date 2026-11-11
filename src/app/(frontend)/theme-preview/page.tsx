import type { Metadata } from "next";

import { noIndexRobots } from "@/lib/metadata";

export const metadata: Metadata = {
  // absolute: 레이아웃 제목 템플릿을 붙이지 않고 기존 제목을 그대로 둔다
  title: { absolute: "팔레트 비교 — 도담" },
  description:
    "제안서 B안 · 추천 팔레트 · 하이브리드 세 팔레트를 같은 화면으로 비교",
  // 개발용 비교 화면이라 검색 결과에 올리지 않는다(robots.txt 에서도 막는다)
  robots: noIndexRobots,
};

// 팔레트 비교 전용 페이지다. 세 후보를 나란히 놓고 보는 것이 목적이라
// 시맨틱 토큰 대신 각 후보의 실제 HEX 를 인라인으로 쓴다.
type Palette = {
  id: string;
  label: string;
  origin: string;
  bg: string;
  card: string;
  block: string;
  line: string;
  lineControl: string;
  ink: string;
  inkMuted: string;
  main: string;
  mainHover: string;
  onMain: string;
  accent: string;
  accentText: string;
  mainContrast: number;
  accentContrast: number;
  verdict: string;
};

const PALETTES: Palette[] = [
  {
    id: "proposal",
    label: "B안",
    origin: "제안서 — 히어로 사진 4장 평균색에서 도출",
    bg: "#F7F4EF",
    card: "#FFFFFF",
    block: "#EFE9DE",
    line: "#E3DCD0",
    lineControl: "#938D82",
    ink: "#23251F",
    inkMuted: "#4B4E45",
    main: "#5D7360",
    mainHover: "#43553F",
    onMain: "#F7F4EF",
    accent: "#5D7360",
    accentText: "#4B4E45",
    mainContrast: 4.68,
    accentContrast: 4.68,
    verdict: "강조색 자리가 비어 있다. 주색 채도 0.039 로 거의 회색.",
  },
  {
    id: "recommended",
    label: "추천 팔레트",
    origin: "디자인 피드백 — 추천 팔레트 A+B 통합",
    bg: "#FEFAE0",
    card: "#FFFFFF",
    block: "#E9EDC9",
    line: "#CCD5AE",
    lineControl: "#B78758",
    ink: "#283618",
    inkMuted: "#4B5B3B",
    main: "#606C38",
    mainHover: "#4F5A26",
    onMain: "#FEFAE0",
    accent: "#BC6C25",
    accentText: "#AD5E11",
    mainContrast: 5.4,
    accentContrast: 3.76,
    verdict: "3색이 모두 선다. 다만 바탕의 노란기가 강하다.",
  },
  {
    id: "hybrid",
    label: "현재 조합",
    origin: "제안서 B안의 바탕·메인·호버 + 추천 팔레트의 강조",
    bg: "#F7F4EF",
    card: "#FFFFFF",
    block: "#EFE9DE",
    line: "#E3DCD0",
    lineControl: "#938D82",
    ink: "#23251F",
    inkMuted: "#4B4E45",
    main: "#5D7360",
    mainHover: "#43553F",
    onMain: "#F7F4EF",
    accent: "#BC6C25",
    accentText: "#AA5C0B",
    mainContrast: 4.68,
    accentContrast: 3.6,
    verdict: "B안의 세이지 액션에 러스트 강조색을 더한 조합.",
  },
];

function Swatch({ hex, name }: { hex: string; name: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="size-7 shrink-0 rounded-sm border border-black/10"
        style={{ background: hex }}
        aria-hidden="true"
      />
      <span className="min-w-0 text-[11px] leading-tight">
        <span className="block font-medium">{name}</span>
        <span className="block font-mono text-[10px] opacity-70">{hex}</span>
      </span>
    </div>
  );
}

/** 같은 UI 를 세 팔레트로 각각 렌더링해 맥락에서 비교한다. */
function Mock({ p }: { p: Palette }) {
  return (
    <div
      className="rounded-sm border p-5"
      style={{ background: p.bg, borderColor: p.line, color: p.ink }}
    >
      <p
        className="mb-1 text-[11px] font-medium tracking-wider"
        style={{ color: p.accentText }}
      >
        경기 용인시 기흥구 죽전
      </p>
      <h3
        className="mb-3 font-heading text-2xl leading-snug"
        style={{ color: p.ink }}
      >
        마음이 쉬어가는 자리
      </h3>
      <p className="mb-4 text-sm leading-7" style={{ color: p.inkMuted }}>
        우울·불안·불면, 성인 ADHD, 청소년 상담을 진료합니다.
      </p>

      {/* 카드 */}
      <div
        className="mb-4 rounded-sm border p-4"
        style={{ background: p.card, borderColor: p.line }}
      >
        <div className="mb-2 flex items-center gap-2">
          <span
            className="size-2 rounded-full"
            style={{ background: p.main }}
            aria-hidden="true"
          />
          <span className="text-xs font-medium">지금 진료 중</span>
        </div>
        <p className="font-heading text-xl" style={{ color: p.ink }}>
          오늘 19:00까지
        </p>
      </div>

      {/* 블록 */}
      <div
        className="mb-4 flex items-center justify-between gap-3 rounded-sm p-3 text-xs"
        style={{ background: p.block, color: p.inkMuted }}
      >
        <span>점심시간 13:00 – 14:30</span>
        <span
          className="rounded-full px-2 py-0.5 text-[11px] font-medium"
          style={{ background: p.accent, color: "#FFFFFF" }}
        >
          휴게
        </span>
      </div>

      {/* 액션 */}
      <div className="flex flex-wrap gap-2">
        <span
          className="inline-flex min-h-11 items-center rounded-sm px-4 text-sm font-medium"
          style={{ background: p.main, color: p.onMain }}
        >
          전화 걸기
        </span>
        <span
          className="inline-flex min-h-11 items-center rounded-sm border px-4 text-sm font-medium"
          style={{ borderColor: p.lineControl, color: p.ink }}
        >
          길찾기
        </span>
      </div>
    </div>
  );
}

export default function ThemePreview() {
  return (
    <div className="min-h-full bg-[#F7F4EF] text-[#23251F]">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <header className="mb-12">
          <p className="text-xs font-medium tracking-widest text-[#4B4E45]">
            팔레트 비교
          </p>
          <h1 className="mt-3 font-heading text-4xl leading-tight">
            세 후보를 같은 화면으로
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-8 text-[#4B4E45]">
            같은 UI 를 세 팔레트로 각각 렌더링했습니다. 색만 다르고
            구조·글자·간격은 동일하므로, 차이로 보이는 것은 전부 색의
            차이입니다.
          </p>
        </header>

        {/* 비교 */}
        <section className="mb-14">
          <div className="grid gap-6 lg:grid-cols-3">
            {PALETTES.map((p) => (
              <div key={p.id} className="flex flex-col gap-3">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h2 className="font-heading text-xl">{p.label}</h2>
                    {p.id === "hybrid" && (
                      <span className="rounded-sm bg-[#5D7360] px-2 py-0.5 text-[11px] font-medium text-white">
                        현재 적용
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-6 text-[#4B4E45]">
                    {p.origin}
                  </p>
                </div>
                <Mock p={p} />
                <p className="text-xs leading-6 text-[#4B4E45]">{p.verdict}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 토큰 */}
        <section className="mb-14">
          <h2 className="mb-5 font-heading text-2xl">색 값</h2>
          <div className="grid gap-6 lg:grid-cols-3">
            {PALETTES.map((p) => (
              <div
                key={p.id}
                className="rounded-sm border border-[#E3DCD0] bg-white p-4"
              >
                <p className="mb-3 text-sm font-medium">{p.label}</p>
                <div className="grid gap-2.5">
                  <Swatch hex={p.bg} name="배경" />
                  <Swatch hex={p.block} name="블록" />
                  <Swatch hex={p.line} name="경계선" />
                  <Swatch hex={p.main} name="메인" />
                  <Swatch hex={p.mainHover} name="메인 호버" />
                  <Swatch hex={p.accent} name="강조" />
                  <Swatch hex={p.ink} name="본문" />
                  <Swatch hex={p.inkMuted} name="보조 글자" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 대비 */}
        <section className="mb-14">
          <h2 className="mb-5 font-heading text-2xl">메인·강조의 세기</h2>
          <div className="overflow-x-auto rounded-sm border border-[#E3DCD0] bg-white">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-[#E3DCD0] text-left">
                  <th className="px-4 py-3 font-medium">팔레트</th>
                  <th className="px-4 py-3 font-medium">메인</th>
                  <th className="px-4 py-3 font-medium">바탕 대비</th>
                  <th className="px-4 py-3 font-medium">강조</th>
                  <th className="px-4 py-3 font-medium">바탕 대비</th>
                </tr>
              </thead>
              <tbody>
                {PALETTES.map((p) => (
                  <tr key={p.id} className="border-b border-[#EFE9DE]">
                    <td className="px-4 py-3">{p.label}</td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2">
                        <span
                          className="size-4 rounded-sm border border-black/10"
                          style={{ background: p.main }}
                          aria-hidden="true"
                        />
                        <span className="font-mono text-xs">{p.main}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {p.mainContrast.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2">
                        <span
                          className="size-4 rounded-sm border border-black/10"
                          style={{ background: p.accent }}
                          aria-hidden="true"
                        />
                        <span className="font-mono text-xs">{p.accent}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {p.accentContrast.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs leading-6 text-[#4B4E45]">
            현재 조합은 B안의 바탕·메인·메인 호버에 추천 팔레트의 러스트
            강조색을 더했습니다. 메인(#5D7360)은 바탕 대비 4.68 이지만 스톤
            블록에서는 4.25라, 블록 위 링크 글자에는 ink를 씁니다.
          </p>
        </section>

        <footer className="border-t border-[#E3DCD0] pt-7">
          <p className="text-xs leading-6 text-[#4B4E45]">
            이 페이지는 비교용입니다. 현재 globals.css 에는 선택한 조합이
            적용되어 있습니다: B안의 바탕·메인·메인 호버와 추천 팔레트의 러스트
            강조색.
          </p>
        </footer>
      </div>
    </div>
  );
}
