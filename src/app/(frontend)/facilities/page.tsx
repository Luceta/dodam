import type { Metadata } from "next";

import { Breadcrumb } from "@/components/site/breadcrumb";
import { getFacilityGallery } from "@/lib/content/queries";
import { FacilityGallery } from "./_components/facility-gallery";

export const metadata: Metadata = { title: "내부시설" };

// 내부시설(F010). 구역 탭과 썸네일로 사진을 선택하고 큰 사진을 누르면 확대해서 본다.
// 오른쪽 여백은 xl 이상에서 6rem 이상으로 둔다. 1280px 에서 오른쪽 고정 바(72px + 12px)가 제목을 가렸기 때문이다.
// 구역 설명은 확인 필요 35번이다. 검사·치료 장비 카드는 두지 않는다(사용자 결정 2026-11-02).
export default async function Page() {
  const { items } = await getFacilityGallery();
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 md:py-10 md:pl-[4.2vw] md:pr-[5.5vw] xl:pr-[max(5.5vw,6rem)]"
    >
      <Breadcrumb items={[{ label: "내부시설" }]} />
      <h1 className="mt-4 font-heading text-display-2 font-bold text-foreground md:text-display-1">
        내부시설
      </h1>
      <p className="mt-2 text-body text-muted-foreground">
        처음 오시는 분도 병원 내부 공간을 미리 둘러보실 수 있습니다.
      </p>

      {/* 사진이 한 장도 없으면 갤러리 영역을 그리지 않는다(PRD F010) */}
      {items.length > 0 ? <FacilityGallery items={items} /> : null}
    </main>
  );
}
