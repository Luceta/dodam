"use client"

import { useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FieldError, FormField } from "@/components/site/form-field"
import { Input } from "@/components/site/input"
import { Photo } from "@/components/site/photo"
import { mediaFolders } from "@/lib/media-folder"

import { saveBanners } from "./content-actions"
import {
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import { ContentHeader } from "./content-shared"
import type { AdminBanner } from "./content-types"
import { PersonRemoveButton } from "./person-remove"
import { PhotoChangeButton, usePhotoChange } from "./photo-change"

// 2차 어드민 홈 사진 관리(사용자 요청 2026-12-15: 홈 사진 캐러셀을 어드민에서 바꾸기).
// 사진마다 왼쪽에 공개 화면과 같은 4:3 미리 보기 + "사진 바꾸기", 오른쪽에 사진 설명·"홈에 보이기"·위로/아래로·×.
// "+ 사진 추가"로 줄을 더하고 사진을 고른다. 목록 순서가 캐러셀 순서다. 숨긴 사진은 지우지 않고 캐러셀에서만 빠진다.
// 사진은 고르면 바로 media 로 올려 미리 보기를 바꾸고(photo-change.tsx), 공개 화면에는 "저장"을 눌러야 나간다.
// 값은 화면 상태로 들고 있다가 위쪽 "저장"을 누르면 saveBanners 로 한 번에 저장한다(자주 묻는 질문 화면과 같은 방식).

type Problem = { id: number; message: string }

const labelId = (id: number) => `banner-${id}-label`

/** 저장 전에 화면에서 먼저 보는 빈 칸(서버 parseBannerItems 와 같은 문구) */
function findProblem(banners: readonly AdminBanner[]): Problem | null {
  for (const [index, banner] of banners.entries()) {
    const at = `${index + 1}번째 사진`
    if (banner.mediaId == null)
      return { id: banner.id, message: `${at}: 사진을 골라 주세요.` }
    if (!banner.locationLabel.trim())
      return { id: banner.id, message: `${at}: 사진 설명을 입력해 주세요.` }
  }
  return null
}

function AdminContentBanners({
  banners: initialBanners,
}: {
  banners: readonly AdminBanner[]
}) {
  const [banners, setBanners] = useState(initialBanners)
  const [problem, setProblem] = useState<Problem | null>(null)
  // × 로 뺀 기존 사진 id. 저장할 때 서버에 보내 이것만 지운다
  const deletedIds = useRef(new Set<number>())
  const nextNewId = useRef(0)
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  const photos = usePhotoChange(mediaFolders.banners, (id, media) => {
    edit(id, { mediaId: media.id, photo: media.image })
  })
  const busy = photos.uploading || saving
  const saveButton = useRef<HTMLButtonElement>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const focusLater = usePendingFocus(busy)

  function change(next: (current: readonly AdminBanner[]) => AdminBanner[]) {
    setBanners(next)
    setProblem(null)
    reset()
  }

  function edit(id: number, patch: Partial<AdminBanner>) {
    change((current) =>
      current.map((banner) =>
        banner.id === id ? { ...banner, ...patch } : banner,
      ),
    )
  }

  function move(index: number, by: -1 | 1) {
    change((current) => {
      const next = [...current]
      const [item] = next.splice(index, 1)
      next.splice(index + by, 0, item)
      return next
    })
  }

  function add() {
    nextNewId.current -= 1
    const id = nextNewId.current
    change((current) => [
      ...current,
      {
        id,
        mediaId: null,
        photo: { src: "", alt: "" },
        locationLabel: "",
        isVisible: true,
      },
    ])
    focusLater(() => {
      const input = document.getElementById(labelId(id))
      input?.scrollIntoView({ block: "nearest" })
      input?.focus({ preventScroll: true })
    })
  }

  function remove(id: number) {
    if (id > 0) deletedIds.current.add(id)
    change((current) => current.filter((banner) => banner.id !== id))
    focusLater(() => addButton.current?.focus())
  }

  function save() {
    const found = findProblem(banners)
    setProblem(found)
    if (found) {
      reset()
      focusLater(() => document.getElementById(labelId(found.id))?.focus())
      return
    }
    const input = banners.map(({ id, mediaId, locationLabel, isVisible }) => ({
      id: id > 0 ? id : null,
      mediaId,
      locationLabel,
      isVisible,
    }))
    const deleted = [...deletedIds.current]
    runSave(() => saveBanners(input, deleted), {
      onSuccess: ({ banners: saved }) => {
        deleted.forEach((id) => deletedIds.current.delete(id))
        // 저장된 순서가 화면 순서와 같으므로 새 줄의 임시 id 를 서버 id 로 바꾼다
        setBanners((current) =>
          current.map((banner, index) => ({
            ...banner,
            id: saved[index]?.id ?? banner.id,
          })),
        )
      },
      onSettled: () => focusLater(() => saveButton.current?.focus()),
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <ContentHeader
        title="홈 사진"
        actions={
          <>
            <SaveStatus
              saving={saving}
              state={saveState}
              label="홈 사진 저장 결과"
            />
            <Button
              ref={addButton}
              type="button"
              variant="outline"
              disabled={busy}
              onClick={add}
            >
              + 사진 추가
            </Button>
          </>
        }
        save={
          <Button
            ref={saveButton}
            type="button"
            className="min-w-20"
            disabled={busy}
            onClick={save}
          >
            저장
          </Button>
        }
      />
      <SaveFailure state={saveState} />
      <p className="text-label text-muted-foreground">
        홈 첫 화면 오른쪽 사진입니다. 위에서부터 차례로 5초마다 넘어갑니다.
        &quot;홈에 보이기&quot;를 끄면 지우지 않고 숨깁니다.
      </p>
      <SiteCard>
        {banners.length === 0 ? (
          <p className="text-body text-muted-foreground">
            사진이 없습니다. 사진이 없으면 홈에서 사진 자리가 보이지 않습니다.
          </p>
        ) : (
          <ul className="flex flex-col">
            {banners.map((banner, index) => {
              const name =
                banner.locationLabel.trim() || `${index + 1}번째 사진`
              const error =
                problem?.id === banner.id ? problem.message : undefined
              return (
                <li
                  key={banner.id}
                  className="border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0"
                >
                  <div className="relative flex flex-wrap items-start gap-5">
                    <div className="flex w-48 shrink-0 flex-col gap-2">
                      {banner.photo.src ? (
                        <Photo
                          image={banner.photo}
                          sizes="192px"
                          className="aspect-4/3 w-full"
                        />
                      ) : (
                        <div className="flex aspect-4/3 w-full items-center justify-center rounded-md border border-dashed border-border text-label text-muted-foreground">
                          사진 없음
                        </div>
                      )}
                      <PhotoChangeButton
                        displayName={name}
                        label={
                          banner.mediaId == null ? "사진 고르기" : "사진 바꾸기"
                        }
                        disabled={busy}
                        uploading={photos.isUploading(banner.id)}
                        error={photos.errorOf(banner.id)}
                        onPick={(file) =>
                          photos.change(
                            banner.id,
                            file,
                            banner.locationLabel.trim() || "홈 사진",
                          )
                        }
                      />
                    </div>
                    <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-4 pr-12">
                      <h2 className="text-body-lg font-bold wrap-anywhere text-foreground">
                        {index + 1}. {name}
                      </h2>
                      <FormField
                        id={labelId(banner.id)}
                        label="사진 설명"
                        required
                        hint="예: 접수대. 화면 낭독기가 읽는 이름입니다."
                        error={error}
                      >
                        <Input
                          id={labelId(banner.id)}
                          value={banner.locationLabel}
                          readOnly={saving}
                          autoComplete="off"
                          aria-invalid={error ? true : undefined}
                          onChange={(event) =>
                            edit(banner.id, {
                              locationLabel: event.target.value,
                            })
                          }
                        />
                      </FormField>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 text-body">
                          <input
                            type="checkbox"
                            className="size-5"
                            checked={banner.isVisible}
                            disabled={busy}
                            onChange={(event) =>
                              edit(banner.id, {
                                isVisible: event.target.checked,
                              })
                            }
                          />
                          홈에 보이기
                        </label>
                        <Button
                          type="button"
                          variant="outline"
                          aria-label={`${name} 위로`}
                          disabled={busy || index === 0}
                          onClick={() => move(index, -1)}
                        >
                          ↑ 위로
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          aria-label={`${name} 아래로`}
                          disabled={busy || index === banners.length - 1}
                          onClick={() => move(index, 1)}
                        >
                          ↓ 아래로
                        </Button>
                      </div>
                      {error && banner.mediaId == null ? (
                        <FieldError>{error}</FieldError>
                      ) : null}
                    </div>
                    <div className="absolute -top-2.5 right-0">
                      <PersonRemoveButton
                        displayName={name}
                        isNew={banner.id < 0}
                        disabled={busy}
                        onRemove={() => remove(banner.id)}
                      />
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </SiteCard>
    </div>
  )
}

export { AdminContentBanners }
