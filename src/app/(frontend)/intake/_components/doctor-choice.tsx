"use client";

import { X } from "lucide-react";
import { useRef, useState, type ChangeEvent, type MouseEvent } from "react";

import { FieldError } from "@/components/site/form-field";
import { StatusIndicator } from "@/components/site/status-indicator";
import { cn } from "@/lib/utils";

import {
  RoomClosedPopover,
  type RoomClosedCloseReason,
} from "./room-closed-popover";

/** 희망 의사 선택지 하나. 상관없음은 room·closed 가 없다 */
type DoctorChoiceOption = {
  value: string;
  /** 예: "1진료실" */
  room?: string;
  /** 예: "임미정 원장님", "상관없음" */
  name: string;
  /** 진료실별 접수 마감(사용자 결정 2026-12-22) */
  closed?: boolean;
  /** 마감 안내 팝업 문구(room-closing.ts roomClosedNotice) */
  notice?: string;
};

// 글쓰기 폼(intake-form.tsx)의 "희망하는 의사 선생님" 묶음. 마감 진료실을 막고 안내 팝업을 띄우려고 상태가 필요해 따로 뺐다
// (IntakeForm 은 서버 화면에서도 그려진다). 시안 dev/room-closed-preview (a) 모양:
// - 열린 선택지: 위 줄 진료실(작고 옅게) + 아래 줄 이름
// - 마감 선택지: 라디오만 흐리게(비활성 컨트롤은 WCAG 1.4.11 대비 예외), 이름 줄은 보조 글자색,
//   진료실 줄 옆에 색 점 + "접수 마감"(색만으로 알리지 않는다). 흐림(opacity)으로 글자 대비를 깎지 않는다
// 마감 라디오는 disabled 가 아니라 aria-disabled 다: disabled 면 눌러도 아무 일이 없어 안내 팝업을 띄울 수 없다.
// 누르거나(클릭·스페이스) 방향키로 옮겨 가면 고르지 않고(이전 선택 유지) 그 선택지 바로 아래에 안내 팝업(room-closed-popover.tsx)을 연다.
// 확인·ESC 로 닫으면 그 라디오로 포커스가 돌아온다. 다른 마감 선택지를 누르면 팝업이 그쪽으로 옮겨 간다.
// 수정 화면에서 이미 그 진료실로 저장된 글(keepValue)은 마감 표시는 보이되 그대로 둘 수 있다(서버 검증도 같은 규칙, validate.ts keepRoom).
// 라디오는 지금처럼 제어하지 않는다(폼 값은 FormData 로 읽는다).
function DoctorChoice({
  options,
  checkedValue,
  keepValue,
  closedLabel = "접수 마감",
  error,
  errorId,
}: {
  options: readonly DoctorChoiceOption[];
  /** 처음에 고른 값. 없으면 아무것도 고르지 않은 채로 둔다(새 글 첫 화면) */
  checkedValue?: string;
  /** 마감이어도 고를 수 있는 값(수정 때 저장된 진료실) */
  keepValue?: string;
  closedLabel?: string;
  error?: string;
  errorId: string;
}) {
  // 안내 팝업이 떠 있는 마감 선택지(라디오와 문구). null 이면 닫힘
  const [notice, setNotice] = useState<{
    radio: HTMLInputElement;
    text: string;
  } | null>(null);
  // 팝업이 넘지 않을 영역. Positioner 에 렌더 중 넘겨야 해서 ref 가 아니라 상태로 받는다
  const [fieldset, setFieldset] = useState<HTMLFieldSetElement | null>(null);
  // 마지막으로 고른(막히지 않은) 값. 방향키로 마감 진료실에 닿으면 이 값으로 되돌린다
  const lastValue = useRef(checkedValue);

  const isBlocked = (option: DoctorChoiceOption) =>
    option.closed === true && option.value !== keepValue;

  function openNotice(radio: HTMLInputElement, option: DoctorChoiceOption) {
    setNotice({ radio, text: option.notice ?? "" });
  }

  // 확인·ESC 면 그 선택지로 포커스를 돌린다. 바깥을 눌러 닫혔으면 누른 곳에 둔다
  function closeNotice(reason: RoomClosedCloseReason) {
    const radio = notice?.radio;
    setNotice(null);
    if (reason === "dismiss") radio?.focus();
  }

  // 클릭·스페이스: 기본 동작을 막으면 브라우저가 선택을 이전 상태로 되돌리고 change 도 일어나지 않는다
  function onClick(
    event: MouseEvent<HTMLInputElement>,
    option: DoctorChoiceOption,
  ) {
    if (!isBlocked(option)) return;
    event.preventDefault();
    openNotice(event.currentTarget, option);
  }

  // 방향키로 옮기면 click 없이 바로 change 가 오는 브라우저가 있다. 그때는 직접 이전 선택으로 되돌린다
  function onChange(
    event: ChangeEvent<HTMLInputElement>,
    option: DoctorChoiceOption,
  ) {
    if (!isBlocked(option)) {
      lastValue.current = option.value;
      return;
    }
    const radio = event.currentTarget;
    radio.checked = false;
    const previous = fieldset?.querySelector<HTMLInputElement>(
      `input[type="radio"][value="${lastValue.current}"]`,
    );
    if (previous) previous.checked = true;
    openNotice(radio, option);
  }

  return (
    <fieldset ref={setFieldset} className="flex flex-col gap-1">
      <legend className="text-label font-medium text-foreground">
        희망하는 의사 선생님 <span className="text-muted-foreground">선택</span>
      </legend>
      <div className="mt-1 grid sm:grid-cols-2 lg:grid-cols-4">
        {options.map((option) => (
          <label
            key={option.value}
            // 마감 선택지 표시: 팝업이 열린 채 이 선택지를 누르면 닫지 않고 옮긴다(room-closed-popover.tsx)
            data-room-closed={isBlocked(option) || undefined}
            className="flex min-h-11 items-center gap-3 py-1 text-body text-foreground"
          >
            {/* 고를 수 없는 마감 진료실은 라디오 자리에 × 동그라미를 그린다(사용자 결정 2026-12-23).
                진짜 라디오는 같은 자리에 투명하게 남겨 키보드·화면 읽기("사용할 수 없음")와 누르면 뜨는 팝업을 그대로 둔다 */}
            <span className="relative flex size-5 shrink-0">
              <input
                type="radio"
                name="preferredDoctor"
                value={option.value}
                defaultChecked={option.value === checkedValue}
                aria-disabled={isBlocked(option) || undefined}
                // 서버가 거절하면(마감된 진료실 등) 오류 문구를 이 묶음의 설명으로 읽는다
                aria-describedby={error ? errorId : undefined}
                onClick={(event) => onClick(event, option)}
                onChange={(event) => onChange(event, option)}
                className={cn(
                  "peer size-5 accent-primary focus-visible:ring-2 focus-visible:ring-ring",
                  isBlocked(option)
                    ? "absolute inset-0 m-0 opacity-0"
                    : option.closed && "opacity-50",
                )}
              />
              {isBlocked(option) ? (
                <span
                  aria-hidden
                  className="pointer-events-none flex size-5 items-center justify-center rounded-full border-[1.5px] border-muted-foreground bg-muted text-muted-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
                >
                  <X className="size-3" strokeWidth={3} />
                </span>
              ) : null}
            </span>
            {/* 진료실 줄(작고 옅게) 위에 이름 줄. 의료진 카드와 같은 결.
                label 안이라 접근 가능한 이름은 "1진료실 임미정 원장님"(마감이면 "1진료실 접수 마감 임미정 원장님")으로 이어 읽힌다 */}
            <span className="flex min-w-0 flex-col">
              {option.room ? (
                <span className="flex flex-wrap items-center gap-x-2 text-label text-muted-foreground">
                  {option.room}
                  {option.closed ? (
                    <>
                      {" "}
                      <StatusIndicator
                        tone="closed"
                        className="text-caption font-medium text-brand-accent-text"
                      >
                        {closedLabel}
                      </StatusIndicator>
                    </>
                  ) : null}
                </span>
              ) : null}
              {/* 이름 계산에서 두 줄이 붙어 읽히지 않게 띄어쓰기를 둔다(flex 안이라 화면엔 영향 없음) */}
              {option.room ? " " : null}
              <span className={cn(option.closed && "text-muted-foreground")}>
                {option.name}
              </span>
            </span>
          </label>
        ))}
      </div>
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
      <RoomClosedPopover
        open={notice !== null}
        notice={notice?.text ?? ""}
        anchor={notice?.radio.closest("label") ?? null}
        boundary={fieldset}
        onClose={closeNotice}
      />
    </fieldset>
  );
}

export { DoctorChoice };
export type { DoctorChoiceOption };
