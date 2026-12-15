"use client"

import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FieldError, FormField } from "@/components/site/form-field"
import { Input } from "@/components/site/input"
import { Photo } from "@/components/site/photo"
import { mediaFolders } from "@/lib/media-folder"
import { cn } from "@/lib/utils"

import { saveBanners } from "./content-actions"
import {
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import type { AdminBanner } from "./content-types"
import { PersonRemoveButton } from "./person-remove"
import { PhotoChangeButton, usePhotoChange } from "./photo-change"

// 2차 어드민 홈 사진 관리(사용자 요청 2026-12-15: 홈 사진 캐러셀을 어드민에서 바꾸기).
// 홈 첫 화면 관리 화면(/admin/home)의 아래쪽 영역이다(사용자 결정 2026-12-15: 메뉴를 따로 두지 않는다). 저장 버튼은 이 영역 것이다.
// 사진마다 왼쪽에 공개 화면과 같은 4:3 미리 보기 + "사진 바꾸기", 오른쪽에 사진 설명·"홈에 보이기"·순서(위로/아래로/번호 고르기)·×.
// 위로·아래로를 누르면 포커스가 옮긴 사진의 같은 버튼을 따라가고 그 줄을 잠깐 강조한다. 같은 자리를 다시 누르면
// 자리를 바꾼 옆 사진이 되돌아가므로, 멀리 옮길 때는 "순서" 번호로 한 번에 옮긴다(사용자 요청 2026-12-15).
// "+ 사진 추가"로 줄을 더하고 사진을 고른다. 목록 순서가 캐러셀 순서다. 숨긴 사진은 지우지 않고 캐러셀에서만 빠진다.
// 사진은 고르면 바로 media 로 올려 미리 보기를 바꾸고(photo-change.tsx), 공개 화면에는 "저장"을 눌러야 나간다.
// 값은 화면 상태로 들고 있다가 위쪽 "저장"을 누르면 saveBanners 로 한 번에 저장한다(자주 묻는 질문 화면과 같은 방식).

type Problem = { id: number; message: string }

const labelId = (id: number) => `banner-${id}-label`
const moveButtonId = (id: number, by: -1 | 1) =>
  `banner-${id}-${by < 0 ? "up" : "down"}`

/**
 * 세로로 스크롤되는 가장 가까운 조상(관리 화면은 본문 칸이 스크롤될 수 있다). 없으면 창.
 * 관리 화면은 body 에 overflow: auto 가 걸려 있지만 실제로는 창이 스크롤되므로 body·html 은 창으로 본다
 */
function scrollParentOf(element: HTMLElement): HTMLElement | Window {
  for (
    let node = element.parentElement;
    node && node !== document.body && node !== document.documentElement;
    node = node.parentElement
  ) {
    const { overflowY } = getComputedStyle(node)
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight
    )
      return node
  }
  return window
}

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
  // 방금 옮긴 사진 id. 그 줄을 잠깐 강조한다
  const [moved, setMoved] = useState<number | null>(null)
  useEffect(() => {
    if (moved == null) return
    const timer = setTimeout(() => setMoved(null), 1500)
    return () => clearTimeout(timer)
  }, [moved])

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

  /** id 사진을 to 번째 자리(0부터)로 옮긴다 */
  function moveTo(id: number, to: number) {
    change((current) => {
      const from = current.findIndex((banner) => banner.id === id)
      if (from === -1 || to < 0 || to >= current.length || from === to)
        return [...current]
      const next = [...current]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return next
    })
    setMoved(id)
    focusLater(() =>
      document
        .getElementById(labelId(id))
        ?.closest("li")
        ?.scrollIntoView({ block: "nearest" }),
    )
  }

  /**
   * 위로·아래로. 마우스로 같은 자리를 연달아 눌러도 같은 사진이 계속 움직이도록, 옮긴 사진의 버튼이 화면에서
   * 누르기 전 자리에 그대로 있게 페이지를 함께 스크롤한다(사용자 요청 2026-12-15). 포커스도 그 버튼으로 옮긴다
   * (끝에 닿아 버튼이 꺼지면 반대쪽 버튼으로)
   */
  function moveBy(id: number, index: number, by: -1 | 1) {
    const to = index + by
    const before = document
      .getElementById(moveButtonId(id, by))
      ?.getBoundingClientRect().top
    moveTo(id, to)
    const atEdge = by < 0 ? to === 0 : to === banners.length - 1
    focusLater(() => {
      const button = document.getElementById(moveButtonId(id, by))
      if (button && before !== undefined) {
        scrollParentOf(button).scrollBy({
          top: button.getBoundingClientRect().top - before,
          behavior: "instant",
        })
      }
      document
        .getElementById(moveButtonId(id, atEdge ? (-by as -1 | 1) : by))
        ?.focus({ preventScroll: true })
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
    <section aria-labelledby="banners-title" className="flex flex-col gap-6">
      {/* 홈 첫 화면 관리 화면의 아래쪽 영역이라 제목은 h2 다(위쪽 h1 은 "홈 첫 화면") */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="banners-title"
          className="font-heading text-body-lg font-bold text-foreground md:text-display-2"
        >
          홈 사진
        </h2>
        <div className="flex flex-wrap items-center gap-2">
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
          <Button
            ref={saveButton}
            type="button"
            className="min-w-20"
            aria-label="홈 사진 저장"
            disabled={busy}
            onClick={save}
          >
            저장
          </Button>
        </div>
      </div>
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
                  className={cn(
                    "border-b border-border py-5 transition-colors first:pt-0 last:border-b-0 last:pb-0",
                    moved === banner.id && "rounded-md bg-secondary",
                  )}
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
                        <label className="flex items-center gap-2 text-body">
                          순서
                          <select
                            className="min-h-11 rounded-md border border-input bg-card px-2 text-body"
                            aria-label={`${name} 순서`}
                            value={index + 1}
                            disabled={busy || banners.length < 2}
                            onChange={(event) =>
                              moveTo(banner.id, Number(event.target.value) - 1)
                            }
                          >
                            {banners.map((_, position) => (
                              <option key={position} value={position + 1}>
                                {position + 1}번째
                              </option>
                            ))}
                          </select>
                        </label>
                        <Button
                          id={moveButtonId(banner.id, -1)}
                          type="button"
                          variant="outline"
                          aria-label={`${name} 위로`}
                          disabled={busy || index === 0}
                          onClick={() => moveBy(banner.id, index, -1)}
                        >
                          ↑ 위로
                        </Button>
                        <Button
                          id={moveButtonId(banner.id, 1)}
                          type="button"
                          variant="outline"
                          aria-label={`${name} 아래로`}
                          disabled={busy || index === banners.length - 1}
                          onClick={() => moveBy(banner.id, index, 1)}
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
    </section>
  )
}

export { AdminContentBanners }
