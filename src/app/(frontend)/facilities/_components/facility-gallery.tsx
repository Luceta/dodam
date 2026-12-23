"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PhotoImage } from "@/components/site/photo-image";
import {
  facilityCaption,
  facilityThumbnailLabel,
  facilityViewerLine,
  facilityViewerTitle,
  visibleFacilityZones,
} from "@/lib/content/facility-zones";
import { PHOTO_SIZES } from "@/lib/content/photo-sizes";
import type { FacilityZone } from "@/lib/content/types";
import { cn } from "@/lib/utils";

// 시설(탭)과 사진은 서버 페이지가 getFacilityGallery 로 읽어 넘긴다. 탭 이름·순서는 관리자가 정한 그대로다(사용자 승인 2026-12-23).
// 사진이 0장인 시설은 탭째 숨긴다(PRD F010). 시설 이름은 자유 글이라 탭 id 는 보이는 탭 순번으로 만든다.
// 캡션은 비워도 된다(사용자 승인 2026-12-23). 캡션 줄은 캡션이 있을 때만 그리고, 문구 규칙은 facility-zones.ts 에 있다
function FacilityGallery({ zones }: { zones: readonly FacilityZone[] }) {
  const visibleZones = visibleFacilityZones(zones);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selected = visibleZones[selectedIndex] ?? visibleZones[0];
  const photos = selected?.photos ?? [];
  const photo = photos[selectedPhotoIndex];
  const caption = photo ? facilityCaption(photo.caption) : undefined;

  function selectZone(index: number) {
    setSelectedIndex(index);
    setSelectedPhotoIndex(0);
  }

  // 크게 보기에서 넘기기. 끝에서 처음으로 돌아가고, 닫으면 아래 썸네일도 같은 사진이다
  function showPhoto(step: 1 | -1) {
    setSelectedPhotoIndex(
      (index) => (index + step + photos.length) % photos.length,
    );
  }

  function handleViewerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (photos.length < 2) return;
    if (event.key === "ArrowRight") showPhoto(1);
    else if (event.key === "ArrowLeft") showPhoto(-1);
    else return;
    event.preventDefault();
  }

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) {
    let nextIndex: number | undefined;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % visibleZones.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex =
        (currentIndex - 1 + visibleZones.length) % visibleZones.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = visibleZones.length - 1;
    }

    if (nextIndex === undefined) return;

    event.preventDefault();
    selectZone(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  }

  if (!selected || !photo) return null;

  return (
    <>
      <div
        role="tablist"
        aria-label="구역"
        className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0"
      >
        {visibleZones.map(({ name }, index) => {
          const isSelected = index === selectedIndex;
          return (
            <button
              key={`${index}-${name}`}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={`facility-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls="facility-panel"
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectZone(index)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-label font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground hover:border-main-hover hover:bg-main-hover active:bg-main-hover"
                  : "border-border bg-card text-foreground hover:border-main-hover hover:bg-main-hover hover:text-primary-foreground active:border-main-hover active:bg-main-hover active:text-primary-foreground",
              )}
            >
              {name}
            </button>
          );
        })}
      </div>

      <section
        id="facility-panel"
        role="tabpanel"
        aria-labelledby={`facility-tab-${selectedIndex}`}
        tabIndex={0}
        className="mt-4 flex flex-col"
      >
        <Dialog>
          <DialogTrigger
            render={
              <button
                type="button"
                aria-label={`${photo.photo.alt}, 크게 보기`}
                className="relative block aspect-[2.16/1] w-full cursor-zoom-in overflow-hidden rounded-lg border border-border bg-muted text-left focus-visible:ring-2 focus-visible:ring-ring"
              />
            }
          >
            {/* 첫 화면의 큰 사진: 글과 동시에 받는다 */}
            <PhotoImage
              src={photo.photo.src}
              alt={photo.photo.alt}
              sizes={PHOTO_SIZES.facilityMain}
              priority
              // 직원이 올리는 사진은 비율이 제각각이라 자르지 않고 칸 안에 줄여 넣는다. 남는 자리는 칸 바탕(bg-muted)
              className="object-contain"
            />
          </DialogTrigger>
          {/* 크게 보기: 카드 팝업이 아니라 화면 전체를 어둡게 덮고 사진만 잘리지 않게 띄운다 */}
          <DialogContent
            showCloseButton={false}
            onKeyDown={handleViewerKeyDown}
            className="inset-0 top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col items-center justify-center gap-3 rounded-none bg-photo-viewer/90 p-0 text-photo-viewer-foreground ring-0 sm:max-w-none"
          >
            <DialogTitle className="sr-only">
              {facilityViewerTitle(selected.name, photo.caption)}
            </DialogTitle>
            <DialogClose
              render={
                <button
                  type="button"
                  aria-label="사진 크게 보기 닫기"
                  className="absolute top-3 right-3 z-10 inline-flex size-11 items-center justify-center rounded-full bg-photo-viewer/60 text-photo-viewer-foreground focus-visible:ring-2 focus-visible:ring-photo-viewer-foreground"
                />
              }
            >
              <X aria-hidden className="size-6" />
            </DialogClose>
            <div className="relative h-[78dvh] w-[92vw]">
              <PhotoImage
                src={photo.photo.src}
                alt={photo.photo.alt}
                sizes="100vw"
                className="object-contain"
              />
            </div>
            <p className="px-4 text-center text-label" aria-live="polite">
              {facilityViewerLine(
                photo.caption,
                selectedPhotoIndex,
                photos.length,
              )}
            </p>
            {photos.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="이전 사진"
                  onClick={() => showPhoto(-1)}
                  className="absolute top-1/2 left-2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-photo-viewer/60 text-photo-viewer-foreground focus-visible:ring-2 focus-visible:ring-photo-viewer-foreground md:left-4"
                >
                  <ChevronLeft aria-hidden className="size-6" />
                </button>
                <button
                  type="button"
                  aria-label="다음 사진"
                  onClick={() => showPhoto(1)}
                  className="absolute top-1/2 right-2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-photo-viewer/60 text-photo-viewer-foreground focus-visible:ring-2 focus-visible:ring-photo-viewer-foreground md:right-4"
                >
                  <ChevronRight aria-hidden className="size-6" />
                </button>
              </>
            ) : null}
          </DialogContent>
        </Dialog>

        <div className="mt-3 flex items-center justify-between gap-4">
          <h2 className="text-body-lg font-semibold text-foreground">
            {selected.name}
          </h2>
          <p className="shrink-0 text-label text-muted-foreground">
            {selectedPhotoIndex + 1} / {photos.length}
          </p>
        </div>
        {caption ? (
          <p className="mt-1 text-label text-muted-foreground">{caption}</p>
        ) : null}
        <ul
          aria-label={`${selected.name} 사진 선택`}
          className="mt-3 flex gap-2 overflow-x-auto pb-2"
        >
          {photos.map((item, index) => {
            const isSelected = index === selectedPhotoIndex;
            return (
              <li key={item.photo.src} className="shrink-0">
                <button
                  type="button"
                  aria-label={facilityThumbnailLabel(
                    selected.name,
                    item.caption,
                    index,
                  )}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedPhotoIndex(index)}
                  className={cn(
                    "relative block aspect-[3/2] w-28 overflow-hidden rounded-md border-2 bg-muted transition-colors focus-visible:ring-2 focus-visible:ring-ring md:w-30",
                    isSelected
                      ? "border-primary"
                      : "border-border hover:border-main-hover",
                  )}
                >
                  <PhotoImage
                    src={item.photo.src}
                    alt={item.photo.alt}
                    sizes="120px"
                    // 큰 사진과 같이 자르지 않는다
                    className="object-contain"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

export { FacilityGallery };
