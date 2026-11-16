"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/site/button";
import { FieldError } from "@/components/site/form-field";
import { LoadingSpinner } from "@/components/site/loading-spinner";
import type { StaffMember } from "@/lib/content/types";
import { doctorLabel } from "@/lib/intake/doctor-label";
import type {
  AuthorIntakeLockedView,
  PublicIntakeListItem,
} from "@/lib/intake/types";
import { toKstDate } from "@/lib/kst";

// 공개글(비밀글 아님)을 목록에서 펼쳐 보이는 칸(사용자 결정 2026-11-16: 팝업 없이 그 줄 아래로 펼친다).
// 누구나 보는 것은 희망 의사·기타 특이 사항·병원 답변(있을 때)이고, 이름·생년월일·전화번호는 서버가 담지 않는다.
// 펼칠 때 서버에서 읽는다(GET /intake/preview/{publicId}, 캐시 없음). 읽는 동안은 로딩 표시만, 다 받으면 내용이 한 번에 보인다.
// 아래 [수정][삭제]는 작성자용이다. 누르면 비밀번호 팝업(제목 글 수정·글 삭제)이 뜨고, 맞으면 수정 화면 또는 삭제 확인 창으로 간다.
// 버튼은 테두리 버튼이고 hover·누름은 초록(main-hover)이다(사용자 결정 2026-11-16).
const actionClass =
  "hover:border-main-hover hover:text-main-hover active:border-main-hover active:text-main-hover";

function IntakePublicPreview({
  id,
  item,
  doctors,
  onEdit,
  onDelete,
}: {
  /** 제목 버튼의 aria-controls 가 가리키는 id */
  id: string;
  item: PublicIntakeListItem;
  doctors: readonly StaffMember[];
  onEdit: (trigger: HTMLElement) => void;
  onDelete: (trigger: HTMLElement) => void;
}) {
  const [view, setView] = useState<AuthorIntakeLockedView | null>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch(`/intake/preview/${item.publicId}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        return (await response.json()) as AuthorIntakeLockedView;
      })
      .then((next) => {
        if (alive) setView(next);
      })
      .catch(() => {
        if (alive) setView(null);
      });
    return () => {
      alive = false;
    };
  }, [item.publicId, attempt]);

  return (
    <div
      id={id}
      className="mb-3 rounded-md border border-border bg-card p-4 md:p-5"
    >
      {view === undefined ? (
        <LoadingSpinner label="글 내용" className="py-4" />
      ) : view === null ? (
        <div className="flex flex-wrap items-center gap-3">
          <FieldError>내용을 불러오지 못했습니다.</FieldError>
          <Button
            type="button"
            variant="outline"
            className={actionClass}
            onClick={() => {
              setView(undefined);
              setAttempt((count) => count + 1);
            }}
          >
            다시 불러오기
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <dl className="grid gap-x-6 gap-y-3 text-body md:grid-cols-[8rem_minmax(0,1fr)]">
            <dt className="text-label text-muted-foreground md:text-body">
              희망 의사
            </dt>
            <dd className="text-foreground">
              {doctorLabel(doctors, view.preferredDoctor)}
            </dd>
            <dt className="text-label text-muted-foreground md:text-body">
              기타 특이 사항
            </dt>
            <dd className="whitespace-pre-wrap wrap-anywhere text-foreground">
              {view.memo ?? "없음"}
            </dd>
          </dl>
          {view.reply ? (
            <section
              aria-label="병원 답변"
              className="border-t border-border pt-4"
            >
              <p className="text-label font-semibold text-foreground">
                병원 답변 ·{" "}
                <time dateTime={toKstDate(view.reply.repliedAt)}>
                  {toKstDate(view.reply.repliedAt).replaceAll("-", ".")}
                </time>
              </p>
              <p className="mt-2 whitespace-pre-wrap wrap-anywhere text-body text-foreground">
                {view.reply.body}
              </p>
            </section>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              aria-haspopup="dialog"
              className={actionClass}
              onClick={(event) => onEdit(event.currentTarget)}
            >
              수정
            </Button>
            <Button
              type="button"
              variant="outline"
              aria-haspopup="dialog"
              className={actionClass}
              onClick={(event) => onDelete(event.currentTarget)}
            >
              삭제
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export { IntakePublicPreview };
