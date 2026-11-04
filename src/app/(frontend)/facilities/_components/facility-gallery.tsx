"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { X } from "lucide-react";
import Image from "next/image";

import { Photo } from "@/components/site/photo";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { FacilityGalleryItem, FacilityZone } from "@/lib/content/types";
import { cn } from "@/lib/utils";

// 구역 탭 이름과 순서. 구역 설명은 확인 필요 35번이다
const facilityZones: readonly { zone: FacilityZone; label: string }[] = [
  { zone: "reception", label: "접수·대기실" },
  { zone: "clinicRoom", label: "진료실" },
  { zone: "testingRoom", label: "검사실" },
  { zone: "therapyRoom", label: "치료실" },
  { zone: "counselingRoom", label: "상담실" },
];

// 사진은 서버 페이지가 getFacilityGallery 로 읽어 넘긴다. 사진이 0장인 구역은 탭째 숨긴다(PRD F010)
function FacilityGallery({ items }: { items: readonly FacilityGalleryItem[] }) {
  const visibleZones = facilityZones.filter(({ zone }) =>
    items.some((item) => item.zone === zone),
  );
  const [selectedZone, setSelectedZone] = useState<FacilityZone>(
    visibleZones[0].zone,
  );
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selected = visibleZones.find(({ zone }) => zone === selectedZone)!;
  const photos = items.filter((item) => item.zone === selectedZone);
  const photo = photos[selectedPhotoIndex];

  function selectZone(zone: FacilityZone) {
    setSelectedZone(zone);
    setSelectedPhotoIndex(0);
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
    selectZone(visibleZones[nextIndex].zone);
    tabRefs.current[nextIndex]?.focus();
  }

  if (!photo) return null;

  return (
    <>
      <div
        role="tablist"
        aria-label="구역"
        className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0"
      >
        {visibleZones.map(({ zone, label }, index) => {
          const isSelected = zone === selectedZone;
          return (
            <button
              key={zone}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={`facility-tab-${zone}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls="facility-panel"
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectZone(zone)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-label font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground hover:border-main-hover hover:bg-main-hover active:bg-main-hover"
                  : "border-border bg-card text-foreground hover:border-main-hover hover:bg-main-hover hover:text-primary-foreground active:border-main-hover active:bg-main-hover active:text-primary-foreground",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>

      <section
        id="facility-panel"
        role="tabpanel"
        aria-labelledby={`facility-tab-${selectedZone}`}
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
            <Image
              src={photo.photo.src}
              alt={photo.photo.alt}
              fill
              sizes="(min-width: 1400px) 1200px, (min-width: 768px) 90vw, 100vw"
              className="object-cover"
            />
          </DialogTrigger>
          <DialogContent
            showCloseButton={false}
            className="relative max-w-5xl border-border bg-background p-3 sm:p-5"
          >
            <DialogTitle className="sr-only">
              {selected.label} 사진 크게 보기
            </DialogTitle>
            <DialogClose
              render={
                <button
                  type="button"
                  aria-label="사진 크게 보기 닫기"
                  className="absolute top-3 right-3 z-10 inline-flex size-11 items-center justify-center rounded-full border border-border bg-background text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                />
              }
            >
              <X aria-hidden className="size-5" />
            </DialogClose>
            <Photo
              image={photo.photo}
              sizes="(min-width: 1024px) 960px, 100vw"
              className="mx-auto aspect-square w-full max-w-4xl"
            />
          </DialogContent>
        </Dialog>

        <div className="mt-3 flex items-center justify-between gap-4">
          <h2 className="text-body-lg font-semibold text-foreground">
            {selected.label}
          </h2>
          <p className="shrink-0 text-label text-muted-foreground">
            {selectedPhotoIndex + 1} / {photos.length}
          </p>
        </div>
        {photo.caption !== "병원 입구" ? (
          <p className="mt-1 text-label text-muted-foreground">
            {photo.caption}
          </p>
        ) : null}
        <ul
          aria-label={`${selected.label} 사진 선택`}
          className="mt-3 flex gap-2 overflow-x-auto pb-2"
        >
          {photos.map((item, index) => {
            const isSelected = index === selectedPhotoIndex;
            return (
              <li key={item.photo.src} className="shrink-0">
                <button
                  type="button"
                  aria-label={`사진 ${index + 1}: ${item.caption}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedPhotoIndex(index)}
                  className={cn(
                    "relative block aspect-[3/2] w-28 overflow-hidden rounded-md border-2 transition-colors focus-visible:ring-2 focus-visible:ring-ring md:w-30",
                    isSelected
                      ? "border-primary"
                      : "border-border hover:border-main-hover",
                  )}
                >
                  <Image
                    src={item.photo.src}
                    alt={item.photo.alt}
                    fill
                    sizes="120px"
                    className="object-cover"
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
