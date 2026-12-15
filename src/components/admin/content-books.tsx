"use client"

import { useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { Photo } from "@/components/site/photo"
import { mediaFolders } from "@/lib/media-folder"

import { saveBookCovers } from "./content-actions"
import {
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import type { AdminBook } from "./content-types"
import { PhotoChangeButton, usePhotoChange } from "./photo-change"

// 의료진 화면 아래 "역서 표지"(사용자 요청 2026-12-15: 의료진 어드민에서 역서 사진도 바꾸기).
// 한 권을 두 원장이 함께 번역하므로 원장 줄마다가 아니라 책마다 한 번씩 보여 준다.
// 책마다 공개 화면과 같은 3:4 표지 + "표지 바꾸기". 제목·번역자·판매처는 이 화면에서 고치지 않는다.
// 표지는 고르면 바로 media 로 올려 미리 보기를 바꾸고, "역서 표지 저장"을 눌러야 공개 화면에 나간다.
// 의료진 위쪽 "저장"과 따로 저장한다(사람 목록 저장과 섞지 않는다). 바꾼 책만 보낸다.

function AdminContentBooks({
  books: initialBooks,
}: {
  books: readonly AdminBook[]
}) {
  const [books, setBooks] = useState(initialBooks)
  // 표지를 바꿨지만 아직 저장하지 않은 책 id
  const changed = useRef(new Set<number>())
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  const photos = usePhotoChange(mediaFolders.books, (id, media) => {
    changed.current.add(id)
    setBooks((current) =>
      current.map((book) =>
        book.id === id
          ? { ...book, coverMediaId: media.id, cover: media.image }
          : book,
      ),
    )
    reset()
  })
  const busy = photos.uploading || saving
  const saveButton = useRef<HTMLButtonElement>(null)
  const focusLater = usePendingFocus(busy)

  function save() {
    const input = books
      .filter((book) => changed.current.has(book.id))
      .map(({ id, coverMediaId }) => ({ id, coverMediaId }))
    const sent = input.map(({ id }) => id)
    runSave(() => saveBookCovers(input), {
      onSuccess: () => sent.forEach((id) => changed.current.delete(id)),
      onSettled: () => focusLater(() => saveButton.current?.focus()),
    })
  }

  if (books.length === 0) return null

  return (
    <section aria-labelledby="books-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="books-title"
          className="font-heading text-body-lg font-bold text-foreground md:text-display-2"
        >
          역서 표지
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <SaveStatus
            saving={saving}
            state={saveState}
            label="역서 표지 저장 결과"
          />
          <Button
            ref={saveButton}
            type="button"
            className="min-w-20"
            disabled={busy}
            onClick={save}
          >
            역서 표지 저장
          </Button>
        </div>
      </div>
      <SaveFailure state={saveState} />
      <SiteCard>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-6">
          {books.map((book) => (
            <li key={book.id} className="flex flex-col gap-2">
              {book.cover.src ? (
                <Photo
                  image={book.cover}
                  sizes="160px"
                  className="aspect-3/4 w-full"
                />
              ) : (
                <div className="flex aspect-3/4 w-full items-center justify-center rounded-md border border-dashed border-border text-label text-muted-foreground">
                  표지 없음
                </div>
              )}
              <p className="text-label font-medium break-keep text-foreground">
                {book.title}
              </p>
              {book.translators ? (
                <p className="text-label text-muted-foreground">
                  {book.translators}
                </p>
              ) : null}
              <PhotoChangeButton
                displayName={book.title}
                label={
                  book.coverMediaId == null ? "표지 고르기" : "표지 바꾸기"
                }
                disabled={busy}
                uploading={photos.isUploading(book.id)}
                error={photos.errorOf(book.id)}
                onPick={(file) =>
                  photos.change(book.id, file, `${book.title} 표지`)
                }
              />
            </li>
          ))}
        </ul>
      </SiteCard>
    </section>
  )
}

export { AdminContentBooks }
