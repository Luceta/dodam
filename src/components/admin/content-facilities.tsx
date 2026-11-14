import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FloatingCard } from "@/components/site/floating-card"
import { FormField } from "@/components/site/form-field"
import { Input } from "@/components/site/input"
import { Photo } from "@/components/site/photo"

import type { AdminFacilityZone } from "./content-dummy"
import { ContentHeader } from "./content-shared"

// 2차 어드민 내부시설 관리(PRD F026, 어드민 와이어프레임 버전 8 #facilities). 정적 마크업이다.
// 구역 5개마다 사진 장수, 사진별 삭제(×), 점선 "+ 추가" 칸을 그린다.
// "+ 추가"를 누르면 뜨는 작은 입력 창은 openZone 으로 고른 구역 하나에만 열린 상태로 그린다(사용자 확정: 추가할 때 작은 입력 창에서 입력).
// 추가·삭제·저장·업로드 동작은 Task 024 에서 붙인다.
const ADD_DIALOG_ID = "facility-add-dialog"

function AdminContentFacilities({
  zones,
  openZone,
}: {
  zones: readonly AdminFacilityZone[]
  /** 사진 추가 입력 창이 열린 구역. 없으면 창을 그리지 않는다 */
  openZone?: AdminFacilityZone["zone"]
}) {
  return (
    <div className="flex flex-col gap-6">
      <ContentHeader title="내부시설" />
      <SiteCard className="flex flex-col">
        {zones.map(({ zone, label, photos }) => {
          const isAdding = zone === openZone
          return (
            <section
              key={zone}
              aria-labelledby={`facility-zone-${zone}`}
              className="flex flex-col gap-3 border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0"
            >
              <h2
                id={`facility-zone-${zone}`}
                className="text-body font-bold text-foreground"
              >
                {label}
                <span className="ml-2 text-label font-normal text-muted-foreground">
                  {photos.length}장
                </span>
              </h2>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {photos.map(({ photo, caption }) => (
                  <li key={photo.src} className="relative flex flex-col gap-1">
                    <Photo
                      image={photo}
                      sizes="(min-width: 1024px) 180px, (min-width: 768px) 25vw, 50vw"
                      className="aspect-4/3 w-full"
                    />
                    <p className="text-caption wrap-anywhere text-muted-foreground">
                      {caption}
                    </p>
                    {/* 누르는 영역은 44px, 보이는 동그라미는 그 안의 28px */}
                    <button
                      type="button"
                      aria-label={`${caption} 사진 삭제`}
                      className="group absolute top-0 right-0 flex size-11 items-center justify-center rounded-full"
                    >
                      <span
                        aria-hidden
                        className="flex size-7 items-center justify-center rounded-full border border-input bg-card text-body leading-none text-foreground transition-colors group-hover:border-brand-accent-text group-hover:text-brand-accent-text group-active:border-brand-accent-text group-active:text-brand-accent-text"
                      >
                        ×
                      </span>
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    aria-label={`${label} 사진 추가`}
                    aria-haspopup="dialog"
                    aria-expanded={isAdding}
                    aria-controls={isAdding ? ADD_DIALOG_ID : undefined}
                    className="flex aspect-4/3 w-full items-center justify-center rounded-lg border border-dashed border-input bg-card text-label font-bold text-primary transition-colors hover:border-brand-accent-text hover:text-brand-accent-text active:border-brand-accent-text active:text-brand-accent-text"
                  >
                    + 추가
                  </button>
                </li>
              </ul>
              {isAdding ? <AddPhotoDialog zoneLabel={label} /> : null}
            </section>
          )
        })}
      </SiteCard>
    </div>
  )
}

// "+ 추가"를 눌렀을 때 뜨는 작은 입력 창의 열린 상태. 창 제목은 와이어프레임에 없어 잠정이다(확인 필요)
function AddPhotoDialog({ zoneLabel }: { zoneLabel: string }) {
  return (
    <FloatingCard
      title={`${zoneLabel} 사진 추가`}
      titleId={`${ADD_DIALOG_ID}-title`}
      actions={
        <>
          <Button type="button" variant="outline">
            취소
          </Button>
          <Button type="button">추가</Button>
        </>
      }
    >
      <div id={ADD_DIALOG_ID} className="flex flex-col gap-4">
        <FormField
          id="facility-add-file"
          label="사진 선택"
          required
          hint="JPG·PNG·WebP"
        >
          <Input
            id="facility-add-file"
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            aria-describedby="facility-add-file-hint"
            className="text-label! text-foreground md:text-label!"
          />
        </FormField>
        <FormField id="facility-add-alt" label="사진 설명 글" required>
          <Input id="facility-add-alt" name="alt" required autoComplete="off" />
        </FormField>
        <FormField id="facility-add-caption" label="캡션">
          <Input id="facility-add-caption" name="caption" autoComplete="off" />
        </FormField>
      </div>
    </FloatingCard>
  )
}

export { AdminContentFacilities }
