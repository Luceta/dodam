import type { Metadata } from "next";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { PhotoGate } from "@/components/site/ready-gate";
import { getFacilityGallery } from "@/lib/content/queries";
import { pageMetadata } from "@/lib/metadata";
import { FacilityGallery } from "./_components/facility-gallery";

// 설명은 페이지 소개 문장이다
export const metadata: Metadata = pageMetadata({
  title: "내부시설",
  description: "처음 오시는 분도 병원 내부 공간을 미리 둘러보실 수 있습니다.",
  path: "/facilities",
});

// 내부시설(F010). 구역 탭과 썸네일로 사진을 선택하고 큰 사진을 누르면 확대해서 본다.
// 본문 폭·여백은 다른 하위 페이지와 같은 틀(max-w-5xl)이다. 1280px 에서 본문 오른쪽 끝(1128px)이 오른쪽 고정 바보다 안쪽이라 가리지 않는다.
// 구역 설명은 확인 필요 35번이다. 검사·치료 장비 카드는 두지 않는다(사용자 결정 2026-11-02).
export default async function Page() {
  const { items } = await getFacilityGallery();
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 px-4 side-bar-gutter py-6 md:px-6 md:py-10"
    >
      {/* 큰 사진과 본문을 한 번에 보여 준다 */}
      <PhotoGate wait={items.length > 0 ? 1 : 0} label="내부시설">
        <Breadcrumb items={[{ label: "내부시설" }]} />
        <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground">
          내부시설
        </h1>
        <p className="mt-2 text-body text-muted-foreground">
          처음 오시는 분도 병원 내부 공간을 미리 둘러보실 수 있습니다.
        </p>

        {/* 사진이 한 장도 없으면 갤러리 영역을 그리지 않는다(PRD F010) */}
        {items.length > 0 ? <FacilityGallery items={items} /> : null}
      </PhotoGate>
    </main>
  );
}
