"use client"

import { useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FormField } from "@/components/site/form-field"
import { Input } from "@/components/site/input"
import { Photo } from "@/components/site/photo"
import type { WeeklyScheduleStatus } from "@/lib/content/types"
import { mediaFolders } from "@/lib/media-folder"
import { cn } from "@/lib/utils"

import { saveBooks, saveDoctors } from "./content-actions"
import {
  rawButtonDisabled,
  SaveFailure,
  SaveStatus,
  useContentSave,
  usePendingFocus,
} from "./content-save"
import { ContentHeader, PersonRow } from "./content-shared"
import {
  clinicRooms,
  type AdminBook,
  type AdminDoctor,
  type Workday,
} from "./content-types"
import { PersonRemoveButton } from "./person-remove"
import { PhotoChangeButton, usePhotoChange } from "./photo-change"
import {
  applyCreatedIds,
  cycleDoctorDay,
  doctorHeading,
  focusAfterPersonRemove,
  isNewPerson,
  newDoctor,
  removePerson,
  renamePerson,
  replacePhoto,
  setDoctorFields,
  staffPhotoAlt,
  toDoctorSaveInput,
  vacantRooms,
} from "./staff-edit"

// 2차 어드민 의료진 관리(PRD 17-1 의료진 관리, 어드민 와이어프레임 버전 8 #doctors).
// 원장마다 사진 + "사진 바꾸기", 이름, 진료 요일 월~토 버튼, 그 원장의 역서 표지 + "표지 바꾸기".
// 역서 제목·직함·한 줄 약력·순서는 편집 칸이 없다(와이어프레임에 없음).
// 역서 표지(사용자 요청 2026-12-15: 의사별로 역서 사진 바꾸기)는 책 한 권에 하나라, 두 원장이 함께 번역한 책은
// 한 줄에서 바꾸면 다른 원장 줄에도 같이 바뀐다(같은 책 id 를 함께 고친다).
// 요일 버튼은 누를 때마다 진료 → 오전만 → 휴진으로 바뀐다(Task 024-3). 상태는 색과 함께 글자로도 적는다.
// 이름 고치기, 오른쪽 위 × 로 지우기, "+ 원장 추가"를 둔다(사용자 결정 2026-11-14: 퇴사·교체 대비, 지우기는 완전 삭제).
// 진료실은 1·2·3 고정이다. 기존 원장의 진료실은 바꾸지 않고, 새 원장은 비어 있는 진료실을 골라 진료실·한 줄 약력을 적는다.
// 역서가 없는 저장된 원장 줄에는 "+ 역서 추가"가 있어 제목(필수)·표지(선택)를 넣어 그 원장의 새 역서를 만든다(사용자 요청 2026-12-15).
// 값은 화면 상태로 들고 있다가 위쪽 "저장"을 누르면 역서(saveBooks: 바꾼 표지·새 역서) → 사람 목록(saveDoctors) 순서로 저장한다.
// 역서를 먼저 저장해서, 역서 저장이 실패하면 사람 목록도 저장하지 않는다(새 원장이 두 번 만들어지지 않게).
// 역서가 저장되면 바로 새 역서의 임시 id 를 만든 책 id 로 바꿔, 뒤의 사람 저장이 실패해도 다시 저장할 때 책이 두 번 만들어지지 않는다.
const statusView: Record<
  WeeklyScheduleStatus,
  { label: string; className: string }
> = {
  open: {
    label: "진료",
    className: "border-primary bg-primary text-primary-foreground",
  },
  morningOnly: {
    label: "오전만",
    className: "border-brand-accent-text bg-brand-accent-soft text-foreground",
  },
  // 오전만과 같은 색에 테두리를 점선으로 바꿔 글자 말고도 구분되게 한다
  afternoonOnly: {
    label: "오후만",
    className:
      "border-dashed border-brand-accent-text bg-brand-accent-soft text-foreground",
  },
  closed: {
    label: "휴진",
    className: "border-input bg-card text-muted-foreground",
  },
}

function AdminContentDoctors({
  doctors: initialDoctors,
  books: initialBooks,
}: {
  doctors: readonly AdminDoctor[]
  books: readonly AdminBook[]
}) {
  const [doctors, setDoctors] = useState(initialDoctors)
  const [books, setBooks] = useState(initialBooks)
  // 표지를 바꿨지만 아직 저장하지 않은 기존 책 id
  const changedBooks = useRef(new Set<number>())
  // "+ 역서 추가"로 만든 책의 임시 id(-1, -2, …). 저장하면 만든 책 id 로 바뀐다
  const nextNewBookId = useRef(0)
  const [bookProblem, setBookProblem] = useState<{
    id: number
    message: string
  } | null>(null)
  // × 로 뺀 기존 원장 id. 저장할 때 서버에 보내 이것만 지운다(다른 관리자가 그 사이 추가한 원장은 지우지 않는다)
  const deletedIds = useRef(new Set<number>())
  const { saving, state: saveState, run: runSave, reset } = useContentSave()
  const photos = usePhotoChange(mediaFolders.doctors, (id, media) => {
    setDoctors((current) => replacePhoto(current, id, media))
    reset()
  })
  const covers = usePhotoChange(mediaFolders.books, (bookId, media) => {
    if (bookId > 0) changedBooks.current.add(bookId)
    setBooks((current) =>
      current.map((book) =>
        book.id === bookId
          ? { ...book, coverMediaId: media.id, cover: media.image }
          : book,
      ),
    )
    reset()
  })
  const busy = photos.uploading || covers.uploading || saving
  const saveButton = useRef<HTMLButtonElement>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const removeButtons = useRef(new Map<number, HTMLButtonElement>())
  const focusLater = usePendingFocus(busy)
  // 새 원장의 임시 id(-1, -2, …). 저장하면 서버가 만든 id 로 바뀐다
  const nextNewId = useRef(0)
  const vacant = vacantRooms(doctors)

  function edit(change: (current: readonly AdminDoctor[]) => AdminDoctor[]) {
    setDoctors(change)
    reset()
  }

  function cycleDay(id: number, day: Workday) {
    edit((current) => cycleDoctorDay(current, id, day))
  }

  function addDoctor() {
    nextNewId.current -= 1
    const id = nextNewId.current
    edit((current) => [...current, newDoctor(id, vacant[0] ?? null)])
    // 새 줄을 화면에 보이게 하고 이름 칸에 포커스를 둔다
    focusLater(() => {
      const input = document.getElementById(fieldId(id, "name"))
      input?.scrollIntoView({ block: "nearest" })
      input?.focus({ preventScroll: true })
    })
  }

  function removeDoctor(id: number) {
    const target = focusAfterPersonRemove(doctors, id)
    if (!isNewPerson({ id })) deletedIds.current.add(id)
    edit((current) => removePerson(current, id))
    focusLater(
      target.kind === "person"
        ? () => removeButtons.current.get(target.id)?.focus()
        : () => addButton.current?.focus(),
    )
  }

  function addBook(doctorId: number) {
    nextNewBookId.current -= 1
    const id = nextNewBookId.current
    setBooks((current) => [
      ...current,
      {
        id,
        title: "",
        translatorIds: [doctorId],
        coverMediaId: null,
        cover: { src: "", alt: "" },
      },
    ])
    reset()
    focusLater(() => document.getElementById(bookTitleId(id))?.focus())
  }

  function editBookTitle(id: number, title: string) {
    setBooks((current) =>
      current.map((book) => (book.id === id ? { ...book, title } : book)),
    )
    if (bookProblem?.id === id) setBookProblem(null)
    reset()
  }

  function removeNewBook(id: number) {
    setBooks((current) => current.filter((book) => book.id !== id))
    if (bookProblem?.id === id) setBookProblem(null)
    reset()
  }

  function save() {
    // 지운 원장(×)의 새 역서는 보내지 않는다
    const keptDoctorIds = new Set(doctors.map(({ id }) => id))
    const newBooks = books.filter(
      (book) => book.id < 0 && keptDoctorIds.has(book.translatorIds[0]),
    )
    const untitled = newBooks.find((book) => !book.title.trim())
    if (untitled) {
      setBookProblem({ id: untitled.id, message: "역서 제목을 입력해 주세요." })
      reset()
      focusLater(() =>
        document.getElementById(bookTitleId(untitled.id))?.focus(),
      )
      return
    }
    setBookProblem(null)
    const input = toDoctorSaveInput(doctors)
    const deleted = [...deletedIds.current]
    const coverInput = books
      .filter((book) => book.id > 0 && changedBooks.current.has(book.id))
      .map(({ id, coverMediaId }) => ({ id, coverMediaId }))
    const createInput = newBooks.map((book) => ({
      tempId: book.id,
      doctorId: book.translatorIds[0],
      title: book.title,
      coverMediaId: book.coverMediaId,
    }))
    runSave(
      async () => {
        if (coverInput.length > 0 || createInput.length > 0) {
          const saved = await saveBooks(coverInput, createInput)
          if (!saved.ok) return saved
          coverInput.forEach(({ id }) => changedBooks.current.delete(id))
          const createdIds = new Map(
            saved.created.map(({ tempId, id }) => [tempId, id]),
          )
          setBooks((current) =>
            current.map((book) => {
              const id = createdIds.get(book.id)
              return id === undefined
                ? book
                : { ...book, id, title: book.title.trim() }
            }),
          )
        }
        return saveDoctors(input, deleted)
      },
      {
        onSuccess: ({ createdIds }) => {
          deleted.forEach((id) => deletedIds.current.delete(id))
          setDoctors((current) => applyCreatedIds(current, createdIds))
        },
        onSettled: () => {
          focusLater(() => saveButton.current?.focus())
        },
      },
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ContentHeader
        title="의료진"
        actions={
          <>
            {/* 진료실 1·2·3이 모두 차 있으면 누를 수 없다. 원장이 바뀌면 이름·사진을 고치거나, 지운 뒤 추가한다 */}
            <Button
              ref={addButton}
              type="button"
              variant="outline"
              disabled={busy || vacant.length === 0}
              title={
                vacant.length === 0
                  ? "진료실 1·2·3에 모두 원장이 있습니다"
                  : undefined
              }
              onClick={addDoctor}
            >
              + 원장 추가
            </Button>
            {/* 저장 상태는 저장 버튼 바로 앞(자주 묻는 질문 화면과 같은 자리) */}
            <SaveStatus
              saving={saving}
              state={saveState}
              label="의료진 저장 결과"
            />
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
      <SiteCard>
        <ul className="flex flex-col">
          {doctors.map((doctor) => {
            const heading = doctorHeading(doctor)
            const headingId = `doctor-${doctor.id}-name`
            const daysId = `doctor-${doctor.id}-days`
            const isNew = isNewPerson(doctor)
            return (
              <PersonRow
                key={doctor.id}
                headingId={headingId}
                displayName={heading}
                photo={doctor.photo}
                photoControl={
                  <PhotoChangeButton
                    displayName={heading}
                    label={doctor.photoMediaId ? "사진 바꾸기" : "사진 고르기"}
                    disabled={busy}
                    uploading={photos.isUploading(doctor.id)}
                    error={photos.errorOf(doctor.id)}
                    onPick={(file) =>
                      photos.change(
                        doctor.id,
                        file,
                        staffPhotoAlt(doctor.name, doctor.title),
                      )
                    }
                  />
                }
                removeControl={
                  <PersonRemoveButton
                    displayName={heading}
                    isNew={isNew}
                    disabled={busy}
                    registerRef={(element) => {
                      if (element) removeButtons.current.set(doctor.id, element)
                      return () => {
                        removeButtons.current.delete(doctor.id)
                      }
                    }}
                    onRemove={() => removeDoctor(doctor.id)}
                  />
                }
              >
                <FormField
                  id={fieldId(doctor.id, "name")}
                  label="이름"
                  required
                >
                  <Input
                    id={fieldId(doctor.id, "name")}
                    value={doctor.name}
                    onChange={(event) =>
                      edit((current) =>
                        renamePerson(current, doctor.id, event.target.value),
                      )
                    }
                    readOnly={saving}
                    autoComplete="off"
                  />
                </FormField>
                {isNew ? (
                  <NewDoctorFields
                    doctor={doctor}
                    rooms={clinicRooms.filter(
                      (room) =>
                        room === doctor.roomNumber || vacant.includes(room),
                    )}
                    saving={saving}
                    onChange={(fields) =>
                      edit((current) =>
                        setDoctorFields(current, doctor.id, fields),
                      )
                    }
                  />
                ) : null}
                <div className="flex flex-col gap-2">
                  <p
                    id={daysId}
                    className="text-label font-medium text-muted-foreground"
                  >
                    진료 요일
                  </p>
                  {/* 360px 에서는 3칸 두 줄, 넓어지면 한 줄 */}
                  <div
                    role="group"
                    aria-labelledby={`${headingId} ${daysId}`}
                    className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap"
                  >
                    {doctor.days.map(({ day, label, status }) => {
                      const view = statusView[status]
                      return (
                        <button
                          key={day}
                          type="button"
                          // 읽어 주는 이름에 지금 상태를 넣는다(예: "월 오전만"). 누르면 다음 상태로 바뀐다
                          aria-label={`${label} ${view.label}`}
                          disabled={busy}
                          onClick={() => cycleDay(doctor.id, day)}
                          className={cn(
                            "flex min-h-13 flex-col items-center justify-center rounded-lg border px-2 py-1 sm:min-w-16",
                            view.className,
                            rawButtonDisabled,
                          )}
                        >
                          <span className="text-body font-bold">{label}</span>
                          <span className="text-caption">{view.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
                <DoctorBooks
                  doctor={doctor}
                  books={books.filter((book) =>
                    book.translatorIds.includes(doctor.id),
                  )}
                  doctors={doctors}
                  busy={busy}
                  saving={saving}
                  covers={covers}
                  problem={bookProblem}
                  onAdd={() => addBook(doctor.id)}
                  onTitle={editBookTitle}
                  onRemoveNew={removeNewBook}
                />
              </PersonRow>
            )
          })}
        </ul>
      </SiteCard>
    </div>
  )
}

const bookTitleId = (id: number) => `book-new${-id}-title`

// 원장 줄 안의 역서: 책마다 3:4 표지 + "표지 바꾸기". 역서가 하나도 없는 원장에게만 "+ 역서 추가"를 둔다.
// 새로 추가한 책(음수 id)은 제목 칸과 "표지 고르기", 저장 전이면 빼기 버튼이 있다.
// 아직 저장하지 않은 새 원장은 책을 연결할 id 가 없어 역서 칸을 그리지 않는다(저장한 뒤 추가한다)
function DoctorBooks({
  doctor,
  books,
  doctors,
  busy,
  saving,
  covers,
  problem,
  onAdd,
  onTitle,
  onRemoveNew,
}: {
  doctor: AdminDoctor
  books: readonly AdminBook[]
  doctors: readonly AdminDoctor[]
  busy: boolean
  saving: boolean
  covers: ReturnType<typeof usePhotoChange>
  problem: { id: number; message: string } | null
  onAdd: () => void
  onTitle: (id: number, title: string) => void
  onRemoveNew: (id: number) => void
}) {
  if (isNewPerson(doctor)) return null
  const labelId = `doctor-${doctor.id}-books`
  return (
    <div className="flex flex-col gap-2">
      <p id={labelId} className="text-label font-medium text-muted-foreground">
        역서
      </p>
      {books.length > 0 ? (
        <ul
          aria-labelledby={labelId}
          className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-4"
        >
          {books.map((book) => {
            const isNewBook = book.id < 0
            // 함께 번역한 다른 원장. 표지를 바꾸면 그 원장 줄에도 같이 바뀐다
            const others = doctors
              .filter(
                (other) =>
                  other.id !== doctor.id &&
                  book.translatorIds.includes(other.id),
              )
              .map((other) => other.name)
            const name = book.title.trim() || "새 역서"
            const error = problem?.id === book.id ? problem.message : undefined
            return (
              <li key={book.id} className="flex flex-col gap-2">
                {book.cover.src ? (
                  <Photo
                    image={book.cover}
                    sizes="120px"
                    className="aspect-3/4 w-full"
                  />
                ) : (
                  <div className="flex aspect-3/4 w-full items-center justify-center rounded-md border border-dashed border-border text-label text-muted-foreground">
                    표지 없음
                  </div>
                )}
                {isNewBook ? (
                  <FormField
                    id={bookTitleId(book.id)}
                    label="제목"
                    required
                    error={error}
                  >
                    <Input
                      id={bookTitleId(book.id)}
                      value={book.title}
                      readOnly={saving}
                      autoComplete="off"
                      aria-invalid={error ? true : undefined}
                      onChange={(event) => onTitle(book.id, event.target.value)}
                    />
                  </FormField>
                ) : (
                  <p className="text-label break-keep text-foreground">
                    {book.title}
                  </p>
                )}
                {others.length > 0 ? (
                  <p className="text-caption text-muted-foreground">
                    {others.join("·")} 원장과 함께 번역(표지가 같이 바뀝니다)
                  </p>
                ) : null}
                <PhotoChangeButton
                  displayName={name}
                  label={
                    book.coverMediaId == null ? "표지 고르기" : "표지 바꾸기"
                  }
                  disabled={busy}
                  uploading={covers.isUploading(book.id)}
                  error={covers.errorOf(book.id)}
                  onPick={(file) =>
                    covers.change(book.id, file, `${name} 표지`)
                  }
                />
                {isNewBook ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="px-2"
                    aria-label={`${name} 빼기`}
                    disabled={busy}
                    onClick={() => onRemoveNew(book.id)}
                  >
                    빼기
                  </Button>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}
      {/* 역서가 하나도 없는 원장에게만 둔다(사용자 결정 2026-12-15) */}
      {books.length === 0 ? (
        <div>
          <Button
            type="button"
            variant="outline"
            aria-label={`${doctorHeading(doctor)} 역서 추가`}
            disabled={busy}
            onClick={onAdd}
          >
            + 역서 추가
          </Button>
        </div>
      ) : null}
    </div>
  )
}

/** 원장별 입력 칸 id. 새 원장은 음수 id 라 "doctor-new1-name"처럼 적는다 */
function fieldId(id: number, field: "name" | "room" | "summary"): string {
  return `doctor-${id < 0 ? `new${-id}` : id}-${field}`
}

// 새 원장만: 진료실(비어 있는 진료실 중 하나)과 한 줄 약력(홈·의료진 카드에 보인다)
function NewDoctorFields({
  doctor,
  rooms,
  saving,
  onChange,
}: {
  doctor: AdminDoctor
  /** 고를 수 있는 진료실: 비어 있는 진료실 + 지금 고른 진료실 */
  rooms: readonly number[]
  saving: boolean
  onChange: (fields: { roomNumber?: number; summary?: string }) => void
}) {
  const roomName = fieldId(doctor.id, "room")
  return (
    <>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-label font-medium text-foreground">
          진료실
          <span aria-hidden className="ml-1 text-brand-accent-text">
            *
          </span>
        </legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {rooms.map((room) => (
            <label
              key={room}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-body text-foreground"
            >
              <input
                type="radio"
                name={roomName}
                value={room}
                checked={doctor.roomNumber === room}
                disabled={saving}
                onChange={() => onChange({ roomNumber: room })}
                className="size-5 accent-primary"
              />
              {room}진료실
            </label>
          ))}
        </div>
      </fieldset>
      <FormField
        id={fieldId(doctor.id, "summary")}
        label="한 줄 약력"
        required
        hint="홈과 의료진 카드에 보입니다. 예: ○○대학교 의과대학 졸업 · ○○병원 전문의 취득"
      >
        <Input
          id={fieldId(doctor.id, "summary")}
          value={doctor.summary}
          onChange={(event) => onChange({ summary: event.target.value })}
          readOnly={saving}
          autoComplete="off"
          aria-describedby={`${fieldId(doctor.id, "summary")}-hint`}
        />
      </FormField>
    </>
  )
}

export { AdminContentDoctors }
