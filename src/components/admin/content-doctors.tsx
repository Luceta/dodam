"use client"

import { useRef, useState } from "react"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { FormField } from "@/components/site/form-field"
import { Input, Textarea } from "@/components/site/input"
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
  doctorCareerGroups,
  type AdminBook,
  type AdminDoctor,
  type DoctorCareerCategory,
  type Workday,
} from "./content-types"
import { PersonRemoveButton } from "./person-remove"
import {
  PhotoChangeButton,
  PhotoChangeCover,
  usePhotoChange,
} from "./photo-change"
import {
  applyCreatedIds,
  careerTextRows,
  cycleDoctorDay,
  doctorHeading,
  focusAfterPersonRemove,
  isNewPerson,
  newDoctor,
  nextRoomNumber,
  removePerson,
  renamePerson,
  replacePhoto,
  setDoctorCareer,
  setDoctorSummary,
  staffPhotoAlt,
  tidyDoctorCareers,
  toDoctorSaveInput,
} from "./staff-edit"

// 2차 어드민 의료진 관리(PRD 17-1 의료진 관리, 어드민 와이어프레임 버전 8 #doctors).
// 원장마다 사진 + "사진 바꾸기", 이름, 한 줄 약력, 진료 요일 월~토 버튼, 약력 세 칸, 그 원장의 역서 표지(누르면 표지 바꾸기, 2026-12-22).
// 한 줄 약력·약력은 새 원장·기존 원장 모두 같은 칸에서 고친다(사용자 승인 2026-12-23).
// 약력은 학력·수련 / 경력 / 학회·자격·연수 세 칸에 한 줄에 하나씩 적는다. 적은 한 줄이 공개 원장 상세에 한 줄로 보이게
// 칸은 자동 줄바꿈을 끈다(긴 줄은 옆으로 밀어 본다). 수상·논문은 칸이 없고 저장할 때 DB 값을 그대로 둔다.
// 직함·순서와 저장된 역서의 제목은 편집 칸이 없다(와이어프레임에 없음).
// 역서 표지(사용자 요청 2026-12-15: 의사별로 역서 사진 바꾸기)는 책 한 권에 하나라, 두 원장이 함께 번역한 책은
// 한 줄에서 바꾸면 다른 원장 줄에도 같이 바뀐다(같은 책 id 를 함께 고친다).
// 요일 버튼은 누를 때마다 진료 → 오전만 → 오후만 → 휴진으로 바뀐다(Task 024-3, 오후만은 2026-12-15). 상태는 색과 함께 글자로도 적는다.
// 이름 고치기, 오른쪽 위 × 로 지우기, "+ 원장 추가"를 둔다(사용자 결정 2026-11-14: 퇴사·교체 대비, 지우기는 완전 삭제).
// 기존 원장의 진료실은 바꾸지 않는다. 새 원장은 추가할 때 지금 가장 큰 진료실 번호 다음 번호를 받는다(nextRoomNumber).
// 저장된 원장 줄에는 역서가 있든 없든 역서 격자 끝에 "+ 역서 추가" 칸이 있어 제목(필수)·표지(선택)를 넣어 그 원장의 새 역서를 만든다(사용자 요청 2026-12-15, 역서가 있어도 2026-12-22).
// 역서 ×로 뺀 책은 저장할 때 그 원장 혼자 번역했으면 지우고, 함께 번역했으면 그 원장만 번역자에서 뺀다(2026-12-22).
// 값은 화면 상태로 들고 있다가 위쪽 "저장"을 누르면 역서(saveBooks: 바꾼 표지·뺀 역서·새 역서) → 사람 목록(saveDoctors) 순서로 저장한다.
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
  // 원장 줄의 역서 ×로 뺀 기존 책(책 id·원장 id). 저장할 때 보내고, 저장되면 비운다
  const removedBooks = useRef<{ id: number; doctorId: number }[]>([])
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
    edit((current) => [...current, newDoctor(id, nextRoomNumber(current))])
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

  // 원장 줄의 역서 × : 화면에서만 빼 두고 위쪽 "저장"을 누를 때 반영한다(원장 ×와 같다).
  // 새 책은 그냥 뺀다. 기존 책은 그 원장 혼자 번역했으면 목록에서 빼고, 함께 번역했으면 그 원장만 번역자에서 뺀다
  // (책은 다른 원장 줄에 남는다. 서버도 같은 규칙으로 DB 의 지금 번역자 목록을 보고 정한다, planBookRemoval)
  function removeBook(id: number, doctorId: number) {
    if (id > 0) {
      removedBooks.current.push({ id, doctorId })
      setBooks((current) =>
        current.flatMap((book) => {
          if (book.id !== id) return [book]
          const rest = book.translatorIds.filter((other) => other !== doctorId)
          if (rest.length > 0) return [{ ...book, translatorIds: rest }]
          changedBooks.current.delete(id)
          return []
        }),
      )
    } else {
      setBooks((current) => current.filter((book) => book.id !== id))
    }
    if (bookProblem?.id === id) setBookProblem(null)
    reset()
    focusLater(() => document.getElementById(bookAddId(doctorId))?.focus())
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
    const removeInput = [...removedBooks.current]
    const createInput = newBooks.map((book) => ({
      tempId: book.id,
      doctorId: book.translatorIds[0],
      title: book.title,
      coverMediaId: book.coverMediaId,
    }))
    runSave(
      async () => {
        if (
          coverInput.length > 0 ||
          createInput.length > 0 ||
          removeInput.length > 0
        ) {
          const saved = await saveBooks(coverInput, createInput, removeInput)
          if (!saved.ok) return saved
          coverInput.forEach(({ id }) => changedBooks.current.delete(id))
          // 저장하는 동안 새로 뺀 책은 남긴다
          removedBooks.current = removedBooks.current.slice(removeInput.length)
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
          // 약력 칸도 서버가 저장한 꼴(빈 줄·앞뒤 공백 없음)으로 맞춘다
          setDoctors((current) =>
            applyCreatedIds(tidyDoctorCareers(current), createdIds),
          )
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
            {/* 원장 수는 정해 두지 않는다. 상담진처럼 언제든 추가한다(사용자 요청 2026-12-22) */}
            <Button
              ref={addButton}
              type="button"
              variant="outline"
              disabled={busy}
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
                  <p className="text-label text-muted-foreground">
                    진료실: {doctor.roomNumber}진료실 (자동으로 정해집니다)
                  </p>
                ) : null}
                <FormField
                  id={fieldId(doctor.id, "summary")}
                  label="한 줄 약력"
                  required
                  hint="홈과 의료진 카드에 보입니다. 예: ○○대학교 의과대학 졸업 · ○○병원 전문의 취득"
                >
                  <Input
                    id={fieldId(doctor.id, "summary")}
                    value={doctor.summary}
                    onChange={(event) =>
                      edit((current) =>
                        setDoctorSummary(
                          current,
                          doctor.id,
                          event.target.value,
                        ),
                      )
                    }
                    readOnly={saving}
                    autoComplete="off"
                    aria-describedby={`${fieldId(doctor.id, "summary")}-hint`}
                  />
                </FormField>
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
                <DoctorCareers
                  doctor={doctor}
                  headingId={headingId}
                  saving={saving}
                  onChange={(category, text) =>
                    edit((current) =>
                      setDoctorCareer(current, doctor.id, category, text),
                    )
                  }
                />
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
                  onRemove={(id) => removeBook(id, doctor.id)}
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
const bookAddId = (doctorId: number) => `doctor-${doctorId}-book-add`

// 원장 줄 안의 역서: 3:4 표지 격자. 표지를 누르면 바로 파일 고르기 창이 열린다(사용자 요청 2026-12-22, 카드 아래 버튼 대신).
// 표지 오른쪽 위 ×로 역서를 뺀다(원장 ×와 같은 확인 창, 저장해야 반영).
// 격자 마지막 칸은 표지와 같은 크기의 점선 "+ 역서 추가" 칸이다(사용자 요청 2026-12-22. 역서가 없는 원장도 이 칸 하나만 보인다).
// 표지·추가 칸이 모두 같은 크기라 같은 줄에서 표지 윗선이 맞고, 제목은 줄 수를 자르지 않아 길어도 다 읽힌다.
// 새로 추가한 책(음수 id)은 제목 칸이 있고, 표지 자리를 눌러 표지를 고른다.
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
  onRemove,
}: {
  doctor: AdminDoctor
  books: readonly AdminBook[]
  doctors: readonly AdminDoctor[]
  busy: boolean
  saving: boolean
  covers: ReturnType<typeof usePhotoChange<number>>
  problem: { id: number; message: string } | null
  onAdd: () => void
  onTitle: (id: number, title: string) => void
  onRemove: (id: number) => void
}) {
  const listRef = useRef<HTMLUListElement>(null)
  if (isNewPerson(doctor)) return null
  const labelId = `doctor-${doctor.id}-books`
  const heading = doctorHeading(doctor)
  return (
    <div className="flex flex-col gap-2">
      <p id={labelId} className="text-label font-medium text-muted-foreground">
        역서
      </p>
      <ul
        ref={listRef}
        aria-labelledby={labelId}
        className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-4"
      >
        {books.map((book) => {
          const isNewBook = book.id < 0
          // 함께 번역한 다른 원장. 표지를 바꾸면 그 원장 줄에도 같이 바뀐다
          const others = doctors
            .filter(
              (other) =>
                other.id !== doctor.id && book.translatorIds.includes(other.id),
            )
            .map((other) => other.name)
          const name = book.title.trim() || "새 역서"
          const error = problem?.id === book.id ? problem.message : undefined
          return (
            <li key={book.id} className="relative flex flex-col gap-2">
              <PhotoChangeCover
                displayName={name}
                label={
                  book.coverMediaId == null ? "표지 고르기" : "표지 바꾸기"
                }
                disabled={busy}
                uploading={covers.isUploading(book.id)}
                error={covers.errorOf(book.id)}
                onPick={(file) => covers.change(book.id, file, `${name} 표지`)}
              >
                {book.cover.src ? (
                  <Photo
                    image={book.cover}
                    sizes="120px"
                    className="aspect-3/4 w-full"
                  />
                ) : (
                  <span className="flex aspect-3/4 w-full items-center justify-center rounded-lg border border-dashed border-input bg-card text-label text-muted-foreground">
                    표지 없음
                  </span>
                )}
              </PhotoChangeCover>
              {/* 표지 오른쪽 위. 확인 창은 역서 격자 밖으로 나가지 않게 열 때 자리를 잰다 */}
              <PersonRemoveButton
                displayName={name}
                isNew={isNewBook}
                disabled={busy}
                onRemove={() => onRemove(book.id)}
                className="absolute top-0 right-0"
                compact
                popupBounds={() => listRef.current}
                title={
                  others.length > 0
                    ? `${name}을 ${heading} 역서에서 뺄까요?`
                    : undefined
                }
                description={
                  others.length > 0
                    ? `함께 번역한 ${others.join("·")} 원장의 역서로는 남습니다. 위쪽 "저장"을 누르면 홈페이지에도 반영됩니다.`
                    : undefined
                }
              />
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
            </li>
          )
        })}
        {/* 마지막 칸: 표지와 같은 크기의 점선 칸(내부시설 "+ 추가" 칸과 같은 모양). 새 역서는 이 칸 앞에 붙는다 */}
        <li>
          <button
            id={bookAddId(doctor.id)}
            type="button"
            aria-label={`${heading} 역서 추가`}
            disabled={busy}
            onClick={onAdd}
            className={`flex aspect-3/4 w-full items-center justify-center rounded-lg border border-dashed border-input bg-card px-2 text-center text-label font-bold break-keep text-primary transition-colors hover:border-brand-accent-text hover:text-brand-accent-text active:border-brand-accent-text active:text-brand-accent-text ${rawButtonDisabled}`}
          >
            + 역서 추가
          </button>
        </li>
      </ul>
    </div>
  )
}

/** 원장별 입력 칸 id. 새 원장은 음수 id 라 "doctor-new1-name"처럼 적는다 */
function fieldId(
  id: number,
  field: "name" | "summary" | "careers" | DoctorCareerCategory,
): string {
  return `doctor-${id < 0 ? `new${-id}` : id}-${field}`
}

// 약력 세 칸(사용자 승인 2026-12-23). 칸 제목은 공개 원장 상세의 약력 카드 제목과 같은 글자 모양이다.
// 자동 줄바꿈을 꺼서(wrap="off" + whitespace-pre) 적은 한 줄이 화면에서도 한 줄로 보이고, 좁은 화면에서는 옆으로 밀어 본다.
// 처음 높이는 적은 줄 수 + 1(최소 3줄)이고 세로로 늘이고 줄일 수 있다(field-sizing-fixed: 원본의 내용 맞춤 높이를 끈다)
function DoctorCareers({
  doctor,
  headingId,
  saving,
  onChange,
}: {
  doctor: AdminDoctor
  headingId: string
  saving: boolean
  onChange: (category: DoctorCareerCategory, text: string) => void
}) {
  const labelId = fieldId(doctor.id, "careers")
  const hintId = `${labelId}-hint`
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <p id={labelId} className="text-label font-medium text-foreground">
          약력
        </p>
        <p id={hintId} className="text-caption text-muted-foreground">
          한 줄에 하나씩 적습니다. 적은 한 줄이 원장 상세 화면에 한 줄로 보이고,
          비워 둔 칸은 나오지 않습니다.
        </p>
      </div>
      <div
        role="group"
        aria-labelledby={`${headingId} ${labelId}`}
        className="flex flex-col gap-4"
      >
        {doctorCareerGroups.map(({ category, label }) => {
          const id = fieldId(doctor.id, category)
          const text = doctor.careers[category]
          return (
            <div key={category} className="flex flex-col gap-2">
              <label
                htmlFor={id}
                className="text-body font-semibold text-brand-accent-text"
              >
                {label}
              </label>
              <Textarea
                id={id}
                value={text}
                rows={careerTextRows(text)}
                wrap="off"
                spellCheck={false}
                readOnly={saving}
                aria-describedby={hintId}
                onChange={(event) => onChange(category, event.target.value)}
                className="field-sizing-fixed resize-y overflow-x-auto leading-8 whitespace-pre"
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

export { AdminContentDoctors }
